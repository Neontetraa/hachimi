(function(global){
  const JMPlugins = global.JMPlugins || (global.JMPlugins = {});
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
})(window);

