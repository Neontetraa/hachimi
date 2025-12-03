(function(global){
  const JMPlugins = global.JMPlugins || (global.JMPlugins = {});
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
})(window);

