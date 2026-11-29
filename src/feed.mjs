const channel='https://www.youtube.com/channel/UC29YY5xTzzi0r6m_9c93unA/';
export async function feed(type,cursor){
 let data;
 if(cursor){
 const response=await fetch('https://www.youtube.com/youtubei/v1/browse',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({context:{client:{clientName:'WEB',clientVersion:'2.20261119.01.00',hl:'en'}},continuation:cursor})});
 data=await response.json();
 }else{
 const response=await fetch(channel+type+'?hl=en',{headers:{'Accept-Language':'en-US'},signal:AbortSignal.timeout(10000)});
 const html=await response.text();
 const match=html.match(/var ytInitialData = (\{.*?\});<\/script>/s);
 if(!match)throw Error('Channel unavailable');
 const root=JSON.parse(match[1]);
 const tab=root.contents.twoColumnBrowseResultsRenderer.tabs.find(x=>x.tabRenderer?.selected)?.tabRenderer;
 if(!tab?.content?.richGridRenderer)throw Error('Missing grid');
 data=tab.content.richGridRenderer.contents;
 }
 const items=[];let next=null;
 function walk(o){
 if(!o||typeof o!=='object')return;
 const v=o.lockupViewModel??o.videoRenderer;
 if(v){const id=v.contentId??v.videoId,title=v.metadata?.lockupMetadataViewModel?.title?.content??v.title?.runs?.[0]?.text;
 if(/^[\w-]{11}$/.test(id)&&title)items.push({id,title,live:/BADGE_STYLE_TYPE_LIVE_NOW|THUMBNAIL_OVERLAY_BADGE_STYLE_LIVE|"style":"LIVE"|\d watching"/.test(JSON.stringify([v.contentImage,v.badges,v.thumbnailOverlays,v.metadata?.lockupMetadataViewModel?.metadata]))});return}
 if(o.continuationCommand?.token)next=o.continuationCommand.token;
 Object.values(o).forEach(walk);
 }walk(data);
 if(!items.length&&cursor)throw Error('Missing continuation');
 return {items,next};
}
