import functools,http.server,sys,threading
from playwright.sync_api import sync_playwright
root=sys.argv[1]
s=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=root))
threading.Thread(target=s.serve_forever,daemon=True).start()
try:
    with sync_playwright() as p:
        b=p.chromium.launch()
        page=b.new_page()
        page.goto(f"http://127.0.0.1:{s.server_port}/cdn/v0.4.0/index.html")
        for section in ["model","architecture","training","tradeoffs","usecases","reproduce"]:
            assert page.locator("#"+section).count()==1
        assert page.locator("#architecture tbody tr").count()==5
        assert page.locator("#training tbody tr").count()==9
        result=page.evaluate("""async()=>{const a=VILLM.selfTest();const m=await VILLM.loadModel();const r=await (await fetch('model.json')).json();if(m.generate('toiy ',12)!==r.samples[0])throw Error('UMD parity');const esm=await import('./vi-llm.mjs');const n=await esm.loadModel();if(n.generate('chugj ta ',12)!==r.samples[1])throw Error('ESM parity');return a}""")
        assert result["ok"]
        b.close()
        print("PASS browser UMD + ESM + SHA checked model + native greedy parity")
finally:s.shutdown()
