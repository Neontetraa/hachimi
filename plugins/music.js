(function(global){
  const JMPlugins = global.JMPlugins || (global.JMPlugins = {});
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
})(window);

