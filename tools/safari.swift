// swift safari.swift url width height seconds out.png "js expression"  — opens a page in Safari's own engine (on a Mac), waits, runs a line of script, takes a picture
import AppKit
import WebKit
let a = CommandLine.arguments, W = Double(a[2])!, H = Double(a[3])!, wait = Double(a[4])!
class D: NSObject, WKNavigationDelegate, WKScriptMessageHandler {
  func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) { print("page:", m.body) }
  func webView(_ w: WKWebView, didFail n: WKNavigation!, withError e: Error) { print("failed", e); exit(1) }
  func webView(_ w: WKWebView, didFailProvisionalNavigation n: WKNavigation!, withError e: Error) { print("failed", e); exit(1) }
}
let app = NSApplication.shared; app.setActivationPolicy(.accessory)
let d = D(), conf = WKWebViewConfiguration(); conf.websiteDataStore = .nonPersistent(); conf.userContentController.add(d, name: "log")
conf.userContentController.addUserScript(WKUserScript(source: "addEventListener('error',e=>webkit.messageHandlers.log.postMessage('ERROR '+(e.message||e.target?.src||e.target?.href)),true);addEventListener('unhandledrejection',e=>webkit.messageHandlers.log.postMessage('REJECTED '+(e.reason?.stack||e.reason)));for(const k of ['error','warn','info']){const f=console[k];console[k]=(...x)=>{webkit.messageHandlers.log.postMessage(k+' '+x.map(String).join(' ').slice(0,900));f.apply(console,x)}}", injectionTime: .atDocumentStart, forMainFrameOnly: true))
let win = NSWindow(contentRect: NSRect(x: 0, y: 0, width: W, height: H), styleMask: [.borderless], backing: .buffered, defer: false), v = WKWebView(frame: NSRect(x: 0, y: 0, width: W, height: H), configuration: conf)
v.navigationDelegate = d; win.contentView = v; win.orderFrontRegardless(); v.load(URLRequest(url: URL(string: a[1])!))
DispatchQueue.main.asyncAfter(deadline: .now() + wait) {
  v.callAsyncJavaScript("return String(await (async()=>(" + a[6] + "))())", arguments: [:], in: nil, in: .page) { r in
    switch r { case .success(let x): print("result:", x); case .failure(let e): print("script failed:", e) }
    v.takeSnapshot(with: nil) { i, _ in
      if let i = i, let t = i.tiffRepresentation, let b = NSBitmapImageRep(data: t), let p = b.representation(using: .png, properties: [:]) { try? p.write(to: URL(fileURLWithPath: a[5])) }
      exit(0) } } }
DispatchQueue.main.asyncAfter(deadline: .now() + wait + 45) { print("time is up"); exit(1) }
app.run()
