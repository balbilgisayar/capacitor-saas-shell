import Capacitor

class ShellViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(ShellNavigationPlugin())
    }
}
