// Taschenrechner-Casino als eigenständige Mac-App.
// Alle Dateien liegen in der App selbst (Resources/www), es wird nichts aus dem Internet geladen.
import Cocoa
import WebKit

// Liefert die mitgebrachten Dateien unter rechner://app/... (eigene feste Adresse, damit der Spielstand erhalten bleibt)
final class Files: NSObject, WKURLSchemeHandler {
    let base = Bundle.main.resourceURL!.appendingPathComponent("www").standardizedFileURL
    let types = ["html": "text/html", "js": "text/javascript", "css": "text/css", "png": "image/png", "webmanifest": "application/manifest+json"]

    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        let url = task.request.url!
        let path = url.path.isEmpty || url.path == "/" ? "index.html" : String(url.path.dropFirst())
        let file = base.appendingPathComponent(path).standardizedFileURL
        let ok = file.path.hasPrefix(base.path + "/")
        let data = ok ? try? Data(contentsOf: file) : nil
        let type = types[file.pathExtension] ?? "application/octet-stream"
        let head = ["Content-Type": type.hasPrefix("image") ? type : type + "; charset=utf-8", "Cache-Control": "no-store"]
        task.didReceive(HTTPURLResponse(url: url, statusCode: data == nil ? 404 : 200, httpVersion: "HTTP/1.1", headerFields: head)!)
        task.didReceive(data ?? Data())
        task.didFinish()
    }
    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {}
}

final class AppDelegate: NSObject, NSApplicationDelegate, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler {
    var window: NSWindow!
    var web: WKWebView!
    var pinItem: NSMenuItem!
    let files = Files()
    let testDir: String? = {
        let a = CommandLine.arguments
        guard let i = a.firstIndex(of: "--selftest"), i + 1 < a.count else { return nil }
        return a[i + 1]
    }()

    func applicationDidFinishLaunching(_ note: Notification) {
        let conf = WKWebViewConfiguration()
        conf.setURLSchemeHandler(files, forURLScheme: "rechner")
        conf.mediaTypesRequiringUserActionForPlayback = []
        conf.userContentController.add(self, name: "copy")
        // Kopieren läuft über das Programm, weil die Web-Zwischenablage hier nicht verfügbar ist
        let shim = "Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:t=>{window.webkit.messageHandlers.copy.postMessage(String(t));return Promise.resolve();}}});"
        conf.userContentController.addUserScript(WKUserScript(source: shim, injectionTime: .atDocumentStart, forMainFrameOnly: true))

        let size = NSRect(x: 0, y: 0, width: 480, height: 820)
        web = WKWebView(frame: size, configuration: conf)
        web.navigationDelegate = self
        web.uiDelegate = self
        web.autoresizingMask = [.width, .height]

        window = NSWindow(contentRect: size, styleMask: [.titled, .closable, .miniaturizable, .resizable], backing: .buffered, defer: false)
        window.title = "Taschenrechner"
        window.appearance = NSAppearance(named: .darkAqua)
        window.backgroundColor = NSColor(red: 0.12, green: 0.125, blue: 0.14, alpha: 1)
        window.contentMinSize = NSSize(width: 380, height: 640)
        window.isReleasedWhenClosed = false
        window.contentView = web
        window.center()
        if testDir == nil { window.setFrameAutosaveName("Hauptfenster") }
        buildMenu()
        window.makeKeyAndOrderFront(nil)
        window.makeFirstResponder(web)
        NSApp.activate(ignoringOtherApps: true)
        web.load(URLRequest(url: URL(string: "rechner://app/index.html")!))
        if testDir != nil { DispatchQueue.main.asyncAfter(deadline: .now() + 60) { self.fail("Zeit abgelaufen") } }
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ app: NSApplication) -> Bool { true }

    // ---------- Menü ----------
    func buildMenu() {
        let bar = NSMenu()
        func menu(_ title: String) -> NSMenu {
            let item = NSMenuItem()
            let m = NSMenu(title: title)
            item.submenu = m
            bar.addItem(item)
            return m
        }
        let app = menu("Taschenrechner")
        app.addItem(withTitle: "Über Taschenrechner", action: #selector(NSApplication.orderFrontStandardAboutPanel(_:)), keyEquivalent: "")
        app.addItem(.separator())
        app.addItem(withTitle: "Taschenrechner ausblenden", action: #selector(NSApplication.hide(_:)), keyEquivalent: "h")
        app.addItem(withTitle: "Taschenrechner beenden", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
        let edit = menu("Bearbeiten")
        edit.addItem(withTitle: "Ergebnis kopieren", action: #selector(copyResult), keyEquivalent: "c").target = self
        let win = menu("Fenster")
        win.addItem(withTitle: "Im Dock ablegen", action: #selector(NSWindow.performMiniaturize(_:)), keyEquivalent: "m")
        win.addItem(withTitle: "Schließen", action: #selector(NSWindow.performClose(_:)), keyEquivalent: "w")
        win.addItem(.separator())
        pinItem = win.addItem(withTitle: "Immer im Vordergrund", action: #selector(togglePin), keyEquivalent: "t")
        pinItem.target = self
        NSApp.mainMenu = bar
        if testDir == nil { setPin(UserDefaults.standard.bool(forKey: "pinned")) }
    }
    @objc func copyResult() { web.evaluateJavaScript("document.querySelector('#screen').click()", completionHandler: nil) }
    @objc func togglePin() {
        let on = window.level != .floating
        setPin(on)
        UserDefaults.standard.set(on, forKey: "pinned")
    }
    func setPin(_ on: Bool) {
        window.level = on ? .floating : .normal
        pinItem.state = on ? .on : .off
    }

    // ---------- Verbindung zur Oberfläche ----------
    func userContentController(_ c: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.name == "copy", let text = message.body as? String else { return }
        NSPasteboard.general.clearContents()
        NSPasteboard.general.setString(text, forType: .string)
    }
    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        let a = NSAlert()
        a.messageText = message
        a.addButton(withTitle: "Ja")
        a.addButton(withTitle: "Abbrechen")
        a.beginSheetModal(for: window) { completionHandler($0 == .alertFirstButtonReturn) }
    }
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { webView.reload() }
    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) { if testDir != nil { selftest() } }
    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) { if testDir != nil { fail("\(error)") } }

    // ---------- Selbsttest (nur mit --selftest <Ordner>, läuft beim Bauen) ----------
    func fail(_ why: String) {
        FileHandle.standardError.write(("SELBSTTEST FEHLER: " + why + "\n").data(using: .utf8)!)
        exit(1)
    }
    func selftest() {
        let js = """
        const wait = ms => new Promise(r => setTimeout(r, ms));
        await wait(800);
        S.sound = false; Sfx.on = false;
        const before = S.coins;
        for (const k of ['1', '2', '*', '4', 'Enter']) document.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
        for (let i = 0; i < 100 && !(document.querySelector('#val').textContent === '48' && stat('spint') > 0 && reelsEl.style.display !== 'none' && jackEl.style.opacity === '0'); i++) await wait(100);
        const val = document.querySelector('#val').textContent;
        document.querySelector('#screen').click();
        S.coins += 5; save();
        Casino.open(); await wait(400); document.querySelectorAll('.tabs .btn')[1].click(); await wait(400);
        const fields = document.querySelectorAll('#roBoard .ro-cell, #roBoard .ro-spot').length;
        closeSheet(); await wait(300);
        return JSON.stringify({ before, val, fields, skins: SKINS.length, spun: stat('spint') > 0 });
        """
        web.callAsyncJavaScript(js, arguments: [:], in: nil, in: .page) { result in
            switch result {
            case .failure(let e): self.fail("\(e)")
            case .success(let v):
                let text = (v as? String) ?? "?"
                let clip = NSPasteboard.general.string(forType: .string) ?? ""
                self.web.takeSnapshot(with: nil) { img, _ in
                    let dir = URL(fileURLWithPath: self.testDir!)
                    if let tiff = img?.tiffRepresentation, let png = NSBitmapImageRep(data: tiff)?.representation(using: .png, properties: [:]) {
                        try? png.write(to: dir.appendingPathComponent("fenster.png"))
                    }
                    print(text + " clip=" + clip)
                    fflush(stdout)
                    // kurz warten, damit der Spielstand sicher auf der Platte ist
                    DispatchQueue.main.asyncAfter(deadline: .now() + 2) { NSApp.terminate(nil) }
                }
            }
        }
    }
}

let app = NSApplication.shared
let delegate = AppDelegate()
app.delegate = delegate
app.setActivationPolicy(.regular)
app.run()
