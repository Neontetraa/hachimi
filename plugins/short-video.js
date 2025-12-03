(function(global){
  const JMPlugins = global.JMPlugins || (global.JMPlugins = {});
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
    }).catch((e)=>{ bubble.innerHTML = `<div class="video-card"><div class="视频-title">随机小视频</div><div class="video-meta">网络异常，点击下方打开原视频</div><a class="news-link" href="${origin}" target="_blank" rel="noopener noreferrer">打开原视频</a></div>`; messagesEl.appendChild(item); messagesEl.scrollTop = messagesEl.scrollHeight; toast && toast('小视频接口错误：网络异常'); });
  };
})(window);

