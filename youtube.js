// Only a validated video or playlist ID ever gets passed to the player.
export function parseLink(raw){
  try{
    let value=raw.trim();
    if(!/^https?:\/\//i.test(value))value='https://'+value;
    const url=new URL(value);
    const host=url.hostname.toLowerCase().replace(/^www\./,'');
    const [type,part]=url.pathname.split('/').filter(Boolean);
    const params=url.searchParams;
    let video='',list='';
    if(host==='youtu.be')video=type;
    else if(['youtube.com','m.youtube.com','music.youtube.com','youtube-nocookie.com'].includes(host)){
      if(type==='watch')video=params.get('v');
      else if(['embed','shorts','live','v'].includes(type))video=part;
      else if(type==='playlist')list=params.get('list');
    }
    if(video==='videoseries'){list=params.get('list');video='';}
    if(!/^[a-zA-Z0-9_-]{11}$/.test(video||'')&&!/^[a-zA-Z0-9_-]{10,100}$/.test(list||''))return null;
    let at=params.get('t')||params.get('start')||'';
    const stamp=at.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/);
    const start=stamp?Math.min(86400,+(stamp[1]||0)*3600+ +(stamp[2]||0)*60+ +(stamp[3]||0)):0;
    const watch='https://www.youtube.com/'+(video?'watch?v='+video:'playlist?list='+list);
    const embed=new URL('https://www.youtube.com/embed/'+(video||'videoseries'));
    const options={autoplay:1,playsinline:1,controls:1,loop:1,rel:0};
    if(video)options.playlist=video;
    else {options.list=list; options.listType='playlist';}
    if(start)options.start=start;
    for(const k in options)embed.searchParams.set(k,options[k]);
    return {embed:embed.href,watch};
  }catch{return null;}
}
