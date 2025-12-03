(function(global){
  const JMPlugins = global.JMPlugins || (global.JMPlugins = {});
  let latestNewsList = null;
  let latestNewsTs = 0;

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

  JMPlugins.showNewsDetail = function(index, messagesEl, escapeHtml){
    const item = document.createElement('div'); item.className='message';
    const avatar = document.createElement('div'); avatar.className='msg-avatar'; avatar.textContent='NW';
    const bubble = document.createElement('div'); bubble.className='bubble';
    const meta = document.createElement('div'); meta.className='meta'; meta.textContent = '新闻 · ' + new Date().toLocaleTimeString();
    const right = document.createElement('div'); right.appendChild(bubble); right.appendChild(meta);
    item.appendChild(avatar); item.appendChild(right);
    const list = latestNewsList || [];
    const it = list.find(x=> Number(x.index)===index) || list[index-1];
    if(!it){
      bubble.textContent = `【新闻】未找到编号 ${index} 的新闻，请输入 1-20`;
    }else{
      const title = it.title || '未命名';
      const hot = it.hot || '未知';
      const url = it.url || '';
      bubble.innerHTML = `<div class="news-card"><div class="news-detail"><div class="news-title">${escapeHtml(title)}</div><div class="news-meta">热度：${escapeHtml(hot)} · 排名：${escapeHtml(String(it.index || index))}</div><div class="news-actions"><a class="news-link" href="${url}" target="_blank" rel="noopener noreferrer">打开原文</a></div></div></div>`;
    }
    messagesEl.appendChild(item); messagesEl.scrollTop = messagesEl.scrollHeight;
  };
})(window);

