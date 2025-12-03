(function(global){
  const JMPlugins = global.JMPlugins || (global.JMPlugins = {});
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
})(window);

