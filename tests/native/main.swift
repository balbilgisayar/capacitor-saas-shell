// Run on macOS:
//   swiftc ios/App/App/UrlPolicy.swift tests/native/main.swift -o /tmp/url-policy && /tmp/url-policy
import Foundation

let hosts = ["app.example.com", "login.sso.test", "*.tenant.test"]
let panel = URL(string: "https://app.example.com/dashboard")!
var failures = 0
var total = 0

func fixtures(_ name: String) -> [[String]] {
    let text = try! String(contentsOfFile: "tests/fixtures/\(name).tsv", encoding: .utf8)
    return text.split(separator: "\n").map { $0.split(separator: "\t").map(String.init) }
}

func check(_ input: String, _ expected: String, _ actual: String) {
    total += 1
    if expected != actual {
        failures += 1
        print("FAIL \(input): expected \(expected), got \(actual)")
    }
}

for row in fixtures("navigation") {
    check(row[0], row[1], URL(string: row[0]).map { UrlPolicy.classify($0, hosts).rawValue } ?? "block")
}
for row in fixtures("deeplinks") {
    let target = URL(string: row[0]).flatMap {
        UrlPolicy.resolveDeepLink($0, panelUrl: panel, allowedHosts: hosts, scheme: "myapp")
    }
    check(row[0], row[1], target?.absoluteString ?? "-")
}
print("UrlPolicy.swift: \(total - failures)/\(total) fixtures passed")
exit(failures == 0 ? 0 : 1)
