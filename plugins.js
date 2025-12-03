// JM Plugins: separate feature implementations
(function(global){
  const JMPlugins = {};
  let latestNewsList = null;
  let latestNewsTs = 0;

  JMPlugins.sseAi = function(backendBase, messagesEl, toast, query){
    if(!backendBase){ toast && toast('后端地址未配置，请先登录并选择服务器'); return; }
    const url = backendBase + '/ai?q=' + encodeURIComponent(query || '你好');
    const es = new EventSource(url);
    const item = document.createElement('div'); item.className = 'message';
    const bubble = document.createElement('div'); bubble.className='bubble'; bubble.textContent='';
    const meta = document.createElement('div'); meta.className='meta'; meta.textContent = '圆头耄耋 · ' + new Date().toLocaleTimeString();
    const avatar = document.createElement('div'); avatar.className='msg-avatar'; avatar.textContent='AI';
    const right = document.createElement('div'); right.appendChild(bubble); right.appendChild(meta);
    item.appendChild(avatar); item.appendChild(right);
    messagesEl.appendChild(item);
    messagesEl.scrollTop = messagesEl.scrollHeight;

    es.addEventListener('token', (e)=>{ try{ const d = JSON.parse(e.data); bubble.textContent += (d.content||''); }catch{} messagesEl.scrollTop = messagesEl.scrollHeight; });
    es.addEventListener('summary', ()=>{});
    es.addEventListener('done', ()=>{ es.close(); });
    es.addEventListener('fail', (e)=>{ try{ const d = JSON.parse(e.data||'{}'); bubble.textContent = `【AI错误】${d.message||'未知错误'}${d.code?` (code ${d.code})`:''}` + (d.detail? `\n${String(d.detail).slice(0,300)}`:''); toast && toast(`AI接口错误：${d.message||'未知错误'}`); }catch{ bubble.textContent = '【AI错误】接口返回异常'; toast && toast('AI接口错误：接口返回异常'); } messagesEl.scrollTop = messagesEl.scrollHeight; es.close(); });
    es.addEventListener('error', ()=>{ bubble.textContent = '【AI错误】接口返回异常'; toast && toast('AI接口错误：接口返回异常'); messagesEl.scrollTop = messagesEl.scrollHeight; es.close(); });
    es.onerror = ()=>{ es.close(); toast && toast('AI接口错误或未配置密钥'); };
  };

  JMPlugins.fetchWeather = function(city, messagesEl, backendBase, toast){
    const url = backendBase + '/weather?q=' + encodeURIComponent(city);
    fetch(url).then(async (res)=>{
      const data = await res.json().catch(()=>({error:'decode_error'}));
      const item = document.createElement('div'); item.className='message';
      const avatar = document.createElement('div'); avatar.className='msg-avatar'; avatar.textContent='WX';
      const bubble = document.createElement('div'); bubble.className='bubble';
      const meta = document.createElement('div'); meta.className='meta'; meta.textContent = '天气 · ' + new Date().toLocaleTimeString();
      const right = document.createElement('div'); right.appendChild(bubble); right.appendChild(meta);
      item.appendChild(avatar); item.appendChild(right);

      if(res.ok){
        const name = data.name || city;
        const weatherMain = (data.weather && data.weather[0] && data.weather[0].description) || '未知';
        const temp = (data.main && data.main.temp)!=null ? data.main.temp : 'N/A';
        const feels = (data.main && data.main.feels_like)!=null ? data.main.feels_like : 'N/A';
        const hum = (data.main && data.main.humidity)!=null ? data.main.humidity : 'N/A';
        const wind = (data.wind && data.wind.speed)!=null ? data.wind.speed : 'N/A';
        bubble.textContent = `${name} 当前天气：${weatherMain}\n气温：${temp}°C（体感 ${feels}°C）\n湿度：${hum}%\n风速：${wind} m/s`;
      }else{
        const msg = data.message || data.error || '查询失败';
        bubble.textContent = `【天气错误】${msg}`;
        toast && toast(`天气接口错误：${msg}`);
      }
      messagesEl.appendChild(item);
      messagesEl.scrollTop = messagesEl.scrollHeight;
    }).catch((e)=>{
      const item = document.createElement('div'); item.className='message';
      const avatar = document.createElement('div'); avatar.className='msg-avatar'; avatar.textContent='WX';
      const bubble = document.createElement('div'); bubble.className='bubble'; bubble.textContent = `【天气错误】网络异常：${e?.message||e}`;
      const meta = document.createElement('div'); meta.className='meta'; meta.textContent = '天气 · ' + new Date().toLocaleTimeString();
      const right = document.createElement('div'); right.appendChild(bubble); right.appendChild(meta);
      item.appendChild(avatar); item.appendChild(right);
      messagesEl.appendChild(item);
      messagesEl.scrollTop = messagesEl.scrollHeight;
      toast && toast('天气接口错误：网络异常');
    });
  };

  JMPlugins.fetchMusic = function(keyword, messagesEl, toast, escapeHtml){
    const api = 'https://v2.xxapi.cn/api/kugousearch?music=' + encodeURIComponent(keyword);
    const item = document.createElement('div'); item.className='message';
    const avatar = document.createElement('div'); avatar.className='msg-avatar'; avatar.textContent='MU';
    const bubble = document.createElement('div'); bubble.className='bubble';
    const meta = document.createElement('div'); meta.className='meta'; meta.textContent = '音乐 · ' + new Date().toLocaleTimeString();
    const right = document.createElement('div'); right.appendChild(bubble); right.appendChild(meta);
    item.appendChild(avatar); item.appendChild(right);

    const placeholder = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3C8EFF"/><stop offset="1" stop-color="#7fb3ff"/></linearGradient></defs><rect width="100%" height="100%" rx="8" fill="url(#g)"/><text x="50%" y="55%" text-anchor="middle" font-size="22" fill="#fff">♪</text></svg>`);

    fetch(api).then(async (res)=>{
      let data; try{ data = await res.json(); }catch{ data = null; }
      if(res.ok && data){
        const list = Array.isArray(data.data)? data.data : (Array.isArray(data.result)? data.result : []);
        const first = (list||[]).find(it=> it && it.url);
        if(first){
          const cover = first.image || '';
          const title = first.song || keyword;
          const singer = first.singer || '未知歌手';
          const url = first.url;
          bubble.innerHTML = `
            <div class="music-card">
              <img class="music-cover" src="${cover || placeholder}" alt="cover" onerror="this.src='${placeholder}'"/>
              <div class="music-info">
                <div class="music-title">${escapeHtml(title)}</div>
                <div class="music-singer">${escapeHtml(singer)}</div>
                <audio class="music-audio" controls src="${url}"></audio>
              </div>
            </div>
          `;
        }else{
          bubble.textContent = `【音乐】未找到可播放音源：${keyword}`;
          toast && toast('未找到可播放音源');
        }
      }else{
        const msg = (data && (data.message||data.msg)) || `接口返回异常(${res.status})`;
        bubble.textContent = `【音乐错误】${msg}`;
        toast && toast(`音乐接口错误：${msg}`);
      }
      messagesEl.appendChild(item);
      messagesEl.scrollTop = messagesEl.scrollHeight;
    }).catch((e)=>{
      bubble.textContent = `【音乐错误】网络异常：${e?.message||e}`;
      messagesEl.appendChild(item);
      messagesEl.scrollTop = messagesEl.scrollHeight;
      toast && toast('音乐接口错误：网络异常');
    });
  };

  JMPlugins.fetchNews = function(messagesEl, toast, escapeHtml){
    const api = 'https://v2.xxapi.cn/api/weibohot';
    const item = document.createElement('div'); item.className='message';
    const avatar = document.createElement('div'); avatar.className='msg-avatar'; avatar.textContent='NW';
    const bubble = document.createElement('div'); bubble.className='bubble';
    const meta = document.createElement('div'); meta.className='meta'; meta.textContent = '新闻 · ' + new Date().toLocaleTimeString();
    const right = document.createElement('div'); right.appendChild(bubble); right.appendChild(meta);
    item.appendChild(avatar); item.appendChild(right);

    fetch(api).then(async (res)=>{
      let data; try{ data = await res.json(); }catch{ data=null; }
      if(res.ok && data){
        const list = Array.isArray(data.data)? data.data.slice(0,20) : [];
        if(list.length){ latestNewsList = list; latestNewsTs = Date.now(); bubble.innerHTML = `
            <div class="news-card">
              <div class="news-header">微博热榜（前20）</div>
              <div class="news-list">
                ${list.map((it,i)=>`
                  <div class="news-item">
                    <div class="news-index">${escapeHtml(String(it.index || (i+1)))}</div>
                    <div class="news-main">
                      <div class="news-title">${escapeHtml(it.title || '未命名')}</div>
                      <div class="news-hot">热度：${escapeHtml(it.hot || '未知')}</div>
                    </div>
                  </div>
                `).join('')}
              </div>
              <div class="news-tip">请输入数字 1-20 查看对应新闻详情</div>
            </div>
          `;
        }else{ bubble.textContent = '【新闻】未获取到热榜数据'; toast && toast('未获取到热榜数据'); }
      }else{ const msg = (data && (data.message||data.msg)) || `接口返回异常(${res.status})`; bubble.textContent = `【新闻错误】${msg}`; toast && toast(`新闻接口错误：${msg}`); }
      messagesEl.appendChild(item); messagesEl.scrollTop = messagesEl.scrollHeight;
    }).catch((e)=>{ bubble.textContent = `【新闻错误】网络异常：${e?.message||e}`; messagesEl.appendChild(item); messagesEl.scrollTop = messagesEl.scrollHeight; toast && toast('新闻接口错误：网络异常'); });
  };
  JMPlugins.canShowNewsSelection = function(){ return !!(latestNewsList && latestNewsList.length && (Date.now() - latestNewsTs) <= 10*60*1000); };
  JMPlugins.showNewsDetail = function(index, messagesEl, escapeHtml){ const item = document.createElement('div'); item.className='message'; const avatar = document.createElement('div'); avatar.className='msg-avatar'; avatar.textContent='NW'; const bubble = document.createElement('div'); bubble.className='bubble'; const meta = document.createElement('div'); meta.className='meta'; meta.textContent = '新闻 · ' + new Date().toLocaleTimeString(); const right = document.createElement('div'); right.appendChild(bubble); right.appendChild(meta); item.appendChild(avatar); item.appendChild(right); const list = latestNewsList || []; const it = list.find(x=> Number(x.index)===index) || list[index-1]; if(!it){ bubble.textContent = `【新闻】未找到编号 ${index} 的新闻，请输入 1-20`; }else{ const title = it.title || '未命名'; const hot = it.hot || '未知'; const url = it.url || ''; bubble.innerHTML = `<div class="news-card"><div class="news-detail"><div class="news-title">${escapeHtml(title)}</div><div class="news-meta">热度：${escapeHtml(hot)} · 排名：${escapeHtml(String(it.index || index))}</div><div class="news-actions"><a class="news-link" href="${url}" target="_blank" rel="noopener noreferrer">打开原文</a></div></div></div>`; } messagesEl.appendChild(item); messagesEl.scrollTop = messagesEl.scrollHeight; };

  JMPlugins.fetchShortVideo = function(link, messagesEl, toast, escapeHtml){
    const item = document.createElement('div'); item.className='message';
    const avatar = document.createElement('div'); avatar.className='msg-avatar'; avatar.textContent='SV';
    const bubble = document.createElement('div'); bubble.className='bubble';
    const meta = document.createElement('div'); meta.className='meta'; meta.textContent = '小视频 · ' + new Date().toLocaleTimeString();
    const right = document.createElement('div'); right.appendChild(bubble); right.appendChild(meta);
    item.appendChild(avatar); item.appendChild(right);

    const samples = ['https://h5.pipix.com/s/BWmCQUg/','https://h5.pipix.com/s/JuyWW9u/'];
    const origin = (link && link.trim()) ? link.trim() : samples[Math.floor(Math.random()*samples.length)];
    const api = 'https://v2.xxapi.cn/api/pipixia?url=' + encodeURIComponent(origin);

    fetch(api, { headers: { 'Accept': 'application/json' } }).then(async (res)=>{
      let data; try{ data = await res.json(); }catch{ data=null; }
      const d = (data && (data.data || data)) || {};
      const title = d.title || '随机小视频';
      const videoUrl = d.videoUrl || d.video || d.url || d.play || d.play_url || d.download_url || d.download || '';
      if(videoUrl){ bubble.innerHTML = `<div class="video-card"><div class="video-title">${escapeHtml(title)}</div><video class="video-player" src="${videoUrl}" controls preload="metadata" playsinline></video><div class="video-meta">来源：皮皮虾 · 解析接口</div></div>`; } else { bubble.innerHTML = `<div class="video-card"><div class="video-title">${escapeHtml(title)}</div><div class="video-meta">未解析到直链，点击下方打开原视频</div><a class="news-link" href="${origin}" target="_blank" rel="noopener noreferrer">打开原视频</a></div>`; }
      if(!res.ok || (data && data.code !== 200 && data.status !== 200)){ const msg = (data && (data.msg || data.message)) || `状态码 ${res.status}`; toast && toast(`小视频接口提示：${msg}`); }
      messagesEl.appendChild(item); messagesEl.scrollTop = messagesEl.scrollHeight;
    }).catch((e)=>{ bubble.innerHTML = `<div class="video-card"><div class="video-title">随机小视频</div><div class="video-meta">网络异常，点击下方打开原视频</div><a class="news-link" href="${origin}" target="_blank" rel="noopener noreferrer">打开原视频</a></div>`; messagesEl.appendChild(item); messagesEl.scrollTop = messagesEl.scrollHeight; toast && toast('小视频接口错误：网络异常'); });
  };

  JMPlugins.fetchMovie = function(link, messagesEl){
    const item = document.createElement('div'); item.className='message';
    const avatar = document.createElement('div'); avatar.className='msg-avatar'; avatar.textContent='DY';
    const bubble = document.createElement('div'); bubble.className='bubble';
    const meta = document.createElement('div'); meta.className='meta'; meta.textContent = '电影 · ' + new Date().toLocaleTimeString();
    const right = document.createElement('div'); right.appendChild(bubble); right.appendChild(meta);
    item.appendChild(avatar); item.appendChild(right);

    if(!link){ bubble.textContent = '【电影】请提供视频链接，例如：@电影 https://www.iqiyi.com/xxx'; messagesEl.appendChild(item); messagesEl.scrollTop = messagesEl.scrollHeight; return; }
    const parser = 'https://jx.m3u8.tv/jiexi/?url=' + encodeURIComponent(link);
    bubble.innerHTML = `<div class="movie-card"><iframe class="movie-frame" style="width:400px;height:400px;border:none;border-radius:10px;background:#000;" src="${parser}" allow="autoplay; fullscreen; encrypted-media" allowfullscreen referrerpolicy="no-referrer"></iframe><div class="video-meta">解析服务器：jx.m3u8.tv</div></div>`;
    messagesEl.appendChild(item); messagesEl.scrollTop = messagesEl.scrollHeight;
  };

  global.JMPlugins = JMPlugins;
})(window);
 (function(global){
  const JMPlugins = global.JMPlugins || (global.JMPlugins = {});
  function escapeHtml(s){ return String(s).replace(/[&<>]/g, ch=>({"&":"&amp;","<":"&lt;",">":"&gt;"}[ch])); }
  function getToast(){ return function(msg){ const t=document.getElementById('toast'); if(t){ t.textContent=msg; t.classList.add('show'); setTimeout(()=>t.classList.remove('show'), 1800); } }; }
  function getMessagesEl(){ return document.getElementById('messages'); }
  function getBackendBase(){ const server = sessionStorage.getItem('jm_server'); try{ if(server){ const u = new URL(server); return (u.protocol === 'wss:' ? 'https://' : 'http://') + u.host; } }catch{} return ''; }
  global.fetchWeather = function(city){ JMPlugins.fetchWeather && JMPlugins.fetchWeather(city, getMessagesEl(), getBackendBase(), getToast()); };
  global.fetchMusic = function(keyword){ JMPlugins.fetchMusic && JMPlugins.fetchMusic(keyword, getMessagesEl(), getToast(), escapeHtml); };
  global.fetchNews = function(){ JMPlugins.fetchNews && JMPlugins.fetchNews(getMessagesEl(), getToast(), escapeHtml); };
  global.showNewsDetail = function(index){ JMPlugins.showNewsDetail && JMPlugins.showNewsDetail(index, getMessagesEl(), escapeHtml); };
  global.fetchShortVideo = function(url){ JMPlugins.fetchShortVideo && JMPlugins.fetchShortVideo(url, getMessagesEl(), getToast(), escapeHtml); };
  global.fetchMovie = function(url){ JMPlugins.fetchMovie && JMPlugins.fetchMovie(url, getMessagesEl()); };
})(window);
