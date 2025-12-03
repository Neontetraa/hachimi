import json
import os
import tornado.ioloop
import tornado.web
import tornado.websocket
import tornado.httpserver
import tornado.httpclient
import urllib.parse

# 简单内存房间管理（单房间）
clients = set()
member_names = {}

# 读取配置文件（api_key、model_name、api_url）
CONFIG = {}
try:
    cfg_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'config.json')
    if os.path.exists(cfg_path):
        with open(cfg_path, 'r', encoding='utf-8') as f:
            data = json.load(f) or {}
            if isinstance(data, dict):
                CONFIG = data
except Exception:
    CONFIG = {}

class MainHandler(tornado.web.RequestHandler):
    def get(self):
        self.redirect('/login.html')

class ConfigHandler(tornado.web.RequestHandler):
    def get(self):
        ws_url = self.request.protocol.replace('http','ws') + '://' + self.request.host + '/ws'
        self.set_header('Content-Type', 'application/json')
        self.set_header('Access-Control-Allow-Origin', '*')
        self.write(json.dumps({"servers": [ws_url]}))

class AIChatHandler(tornado.web.RequestHandler):
    async def get(self):
        self.set_header('Access-Control-Allow-Origin', '*')
        self.set_header('Access-Control-Allow-Headers', 'Authorization, Content-Type, Accept')
        self.set_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        q = self.get_argument('q', '').strip()
        model_override = self.get_argument('model', None)
        system_override = self.get_argument('sys', None)
        api_key = os.environ.get('SILICONFLOW_API_KEY') or os.environ.get('OPENAI_API_KEY') or os.environ.get('JM_AI_API_KEY') or CONFIG.get('api_key')
        model = model_override or os.environ.get('SILICONFLOW_MODEL') or CONFIG.get('model_name') or 'Qwen/Qwen2.5-7B-Instruct'
        api_base = (os.environ.get('SILICONFLOW_API_URL') or CONFIG.get('api_url') or 'https://api.siliconflow.cn/v1').rstrip('/')
        url = f'{api_base}/chat/completions'
        if not api_key:
            self.set_header('Content-Type', 'text/event-stream')
            self.set_status(401)
            self.write("event: fail\ndata: {\"message\": \"API key not configured\"}\n\n")
            await self.flush()
            return
        self.set_header('Content-Type', 'text/event-stream')
        self.set_header('Cache-Control', 'no-cache')
        self.set_header('Connection', 'keep-alive')
        await self.flush()

        system_prompt = system_override or os.environ.get('SILICONFLOW_SYSTEM_PROMPT', "你是‘圆头耄耄’，一个耐心、简洁且专业的中文助理。请用简洁中文回答用户问题。")
        body = json.dumps({
            "model": model,
            "stream": True,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": q or "你好"}
            ]
        }, ensure_ascii=False)

        client = tornado.httpclient.AsyncHTTPClient()

        acc = []
        def on_chunk(chunk: bytes):
            try:
                txt = chunk.decode('utf-8', errors='ignore')
            except Exception:
                return
            for line in txt.splitlines():
                if not line.startswith('data:'):
                    continue
                data_str = line[5:].strip()
                if not data_str:
                    continue
                if data_str == '[DONE]':
                    self.write("event: done\ndata: [DONE]\n\n")
                    try:
                        self.flush()
                    except Exception:
                        pass
                    return
                try:
                    obj = json.loads(data_str)
                    delta = obj.get('choices', [{}])[0].get('delta', {}).get('content')
                    if delta:
                        acc.append(delta)
                        self.write("event: token\ndata: " + json.dumps({"content": delta}, ensure_ascii=False) + "\n\n")
                        try:
                            self.flush()
                        except Exception:
                            pass
                except Exception:
                    pass

        try:
            resp = await client.fetch(
                url,
                method='POST',
                headers={
                    'Authorization': f'Bearer {api_key}',
                    'Content-Type': 'application/json'
                },
                body=body,
                request_timeout=300,
                streaming_callback=on_chunk,
                raise_error=False,
            )
        except tornado.httpclient.HTTPClientError as e:
            err_body = ''
            try:
                if getattr(e, 'response', None) and e.response.body:
                    err_body = e.response.body.decode('utf-8', 'ignore')
            except Exception:
                pass
            self.write("event: fail\ndata: " + json.dumps({
                "message": str(e),
                "code": getattr(e, 'code', None),
                "detail": err_body
            }, ensure_ascii=False) + "\n\n")
            await self.flush()
            return
        except Exception as e:
            self.write("event: fail\ndata: " + json.dumps({
                "message": "network_error",
                "detail": str(e)
            }, ensure_ascii=False) + "\n\n")
            await self.flush()
            return

        if resp.code != 200:
            err_text = ''
            try:
                err_text = resp.body.decode('utf-8', 'ignore') if resp.body else ''
            except Exception:
                pass
            self.write("event: fail\ndata: " + json.dumps({
                "message": "upstream_error",
                "code": resp.code,
                "detail": err_text
            }, ensure_ascii=False) + "\n\n")
            await self.flush()
            return

        full = ''.join(acc)
        self.write("event: summary\ndata: " + json.dumps({"content": full}, ensure_ascii=False) + "\n\n")
        await self.flush()

CITY_MAP = {
    "北京": (39.9042, 116.4074),
    "上海": (31.2304, 121.4737),
    "广州": (23.1291, 113.2644),
    "深圳": (22.5431, 114.0579),
    "杭州": (30.2741, 120.1551),
    "南京": (32.0603, 118.7969),
    "成都": (30.5728, 104.0668),
    "重庆": (29.5630, 106.5516),
    "西安": (34.3416, 108.9398),
    "武汉": (30.5928, 114.3055),
    "天津": (39.3434, 117.3616),
    "苏州": (31.2989, 120.5853),
    "宁波": (29.8683, 121.5440),
    "无锡": (31.4912, 120.3119),
    "大连": (38.9140, 121.6147),
    "厦门": (24.4798, 118.0894),
    "青岛": (36.0671, 120.3826),
    "济南": (36.6512, 117.1201),
    "郑州": (34.7473, 113.6249),
    "长沙": (28.2282, 112.9388),
    "合肥": (31.8206, 117.2273),
    "福州": (26.0742, 119.2965),
    "昆明": (25.0389, 102.7183),
    "南宁": (22.8170, 108.3669),
    "桂林": (25.2736, 110.2900),
    "贵阳": (26.6470, 106.6300),
    "海口": (20.0442, 110.1999),
    "三亚": (18.2528, 109.5119),
    "石家庄": (38.0428, 114.5149),
    "太原": (37.8706, 112.5489),
    "呼和浩特": (40.8420, 111.7490),
    "银川": (38.4870, 106.2300),
    "兰州": (36.0610, 103.8340),
    "西宁": (36.6170, 101.7780),
    "乌鲁木齐": (43.8256, 87.6168),
    "哈尔滨": (45.8038, 126.5340),
    "长春": (43.8171, 125.3235),
    "吉林": (43.8379, 126.5495),
    "宜宾": (28.7510, 104.6420),
}

class WeatherHandler(tornado.web.RequestHandler):
    async def get(self):
        self.set_header('Access-Control-Allow-Origin', '*')
        city = self.get_argument('q', None)
        lat = self.get_argument('lat', None)
        lon = self.get_argument('lon', None)
        api_key = os.environ.get('WEATHER_API_KEY') or CONFIG.get('weather_api_key')
        base = (os.environ.get('WEATHER_API_URL') or CONFIG.get('weather_api_url') or 'https://api.openweathermap.org/data/2.5').rstrip('/')

        self.set_header('Content-Type', 'application/json; charset=utf-8')

        if not api_key:
            self.set_status(401)
            self.write(json.dumps({
                "error": "api_key_not_configured",
                "message": "Weather API key not configured"
            }, ensure_ascii=False))
            return

        if not city and not (lat and lon):
            self.set_status(400)
            self.write(json.dumps({
                "error": "bad_request",
                "message": "Provide ?q=城市名 或 ?lat=..&lon=.."
            }, ensure_ascii=False))
            return

        client = tornado.httpclient.AsyncHTTPClient()

        if city and not (lat and lon):
            geo_base = (os.environ.get('WEATHER_GEO_API_URL') or CONFIG.get('weather_geo_api_url') or 'https://api.openweathermap.org/geo/1.0').rstrip('/')
            geo_params = {"q": f"{city},CN", "limit": 1, "appid": api_key}
            geo_qs = urllib.parse.urlencode(geo_params)
            geo_url = f"{geo_base}/direct?{geo_qs}"
            try:
                geo_resp = await client.fetch(geo_url, method='GET', request_timeout=15, raise_error=False)
                if geo_resp.code == 200:
                    try:
                        arr = json.loads(geo_resp.body.decode('utf-8', 'ignore') or '[]')
                    except Exception:
                        arr = []
                    if isinstance(arr, list) and len(arr) > 0:
                        lat = arr[0].get('lat')
                        lon = arr[0].get('lon')
            except Exception:
                pass
            if (not lat or not lon) and city in CITY_MAP:
                lat, lon = CITY_MAP[city]

        params = {"appid": api_key, "units": "metric", "lang": "zh_cn"}
        if lat and lon:
            params["lat"] = lat
            params["lon"] = lon
            qs = urllib.parse.urlencode(params)
            url = f"{base}/weather?{qs}"
        elif city:
            params["q"] = city
            qs = urllib.parse.urlencode(params)
            url = f"{base}/weather?{qs}"
        else:
            url = f"{base}/weather?{urllib.parse.urlencode(params)}"

        try:
            resp = await client.fetch(url, method='GET', request_timeout=30, raise_error=False)
        except Exception as e:
            self.set_status(502)
            self.write(json.dumps({
                "error": "network_error",
                "message": str(e)
            }, ensure_ascii=False))
            return

        try:
            body_text = resp.body.decode('utf-8', 'ignore') if resp.body else '{}'
        except Exception:
            body_text = '{}'

        if resp.code != 200:
            self.set_status(resp.code)
            try:
                self.write(body_text)
            except Exception:
                self.write(json.dumps({"error":"upstream_error","code":resp.code}, ensure_ascii=False))
            return

        try:
            self.write(body_text)
        except Exception:
            self.write(json.dumps({"error":"decode_error"}, ensure_ascii=False))
        return

class ChatWebSocket(tornado.websocket.WebSocketHandler):
    def check_origin(self, origin):
        return True

    def open(self):
        clients.add(self)
        member_names[self] = '匿名'
        self.broadcast_members()
        self.broadcast_system('有新用户进入房间')

    def on_message(self, message):
        try:
            data = json.loads(message)
        except Exception:
            data = {"type": "text", "nick": "匿名", "msg": message}
        typ = data.get('type')
        if typ == 'join':
            nick = (data.get('nick') or '匿名').strip()
            member_names[self] = nick
            self.broadcast_system(f"{nick} 加入了房间")
            self.broadcast_members()
        elif typ == 'text':
            nick = member_names.get(self, '匿名')
            msg = data.get('msg','')
            self.broadcast_text(nick, msg)
        else:
            nick = member_names.get(self, '系统')
            self.broadcast_text('系统', f"收到来自 {nick} 的 {typ} 消息（占位响应）")

    def on_close(self):
        nick = member_names.get(self, '匿名')
        clients.discard(self)
        member_names.pop(self, None)
        self.broadcast_system(f"{nick} 离开了房间")
        self.broadcast_members()

    def broadcast_text(self, nick, msg):
        payload = json.dumps({"type":"text","nick":nick,"msg":msg}, ensure_ascii=False)
        for c in list(clients):
            try:
                c.write_message(payload)
            except Exception:
                pass

    def broadcast_system(self, msg):
        payload = json.dumps({"type":"system","msg":msg}, ensure_ascii=False)
        for c in list(clients):
            try:
                c.write_message(payload)
            except Exception:
                pass

    def broadcast_members(self):
        names = [member_names.get(c,'匿名') for c in clients]
        payload = json.dumps({"type":"members","list":names}, ensure_ascii=False)
        for c in list(clients):
            try:
                c.write_message(payload)
            except Exception:
                pass

def make_app():
    settings = dict(
        static_path=os.path.dirname(os.path.abspath(__file__)),
    )
    return tornado.web.Application([
        (r"/", MainHandler),
        (r"/config", ConfigHandler),
        (r"/ai", AIChatHandler),
        (r"/weather", WeatherHandler),
        (r"/ws", ChatWebSocket),
        (r"/(.*)", tornado.web.StaticFileHandler, {"path": settings['static_path']}),
    ], **settings)

if __name__ == "__main__":
    port = int(os.environ.get('PORT','8888'))
    app = make_app()
    server = tornado.httpserver.HTTPServer(app)
    server.listen(port)
    print(f"Server started at http://localhost:{port}")
    tornado.ioloop.IOLoop.current().start()
