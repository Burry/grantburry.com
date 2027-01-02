import XCTest

final class Tests: XCTestCase {
  let safari = XCUIApplication(bundleIdentifier: "com.apple.mobilesafari")

  override func setUp() { continueAfterFailure = true }

  func open(_ path: String, port: Int) {
    safari.launch()
    XCUIDevice.shared.system.open(URL(string: "http://localhost:\(port)/\(path)")!)
    // The first page of a fresh simulator takes its time.
    for label in ["Continue", "Not Now", "Close"] where safari.buttons[label].exists {
      safari.buttons[label].tap()
    }
    let end = Date().addingTimeInterval(420)
    while !isReady(port) {
      if Date() > end {
        keep("late")
        return XCTFail("The page didn't get there.")
      }
      sleep(3)
    }
    sleep(3)
  }
  /// The server knows, because the page tells it.
  func isReady(_ port: Int) -> Bool {
    // A simulator can also read the files of the Mac it runs on.
    if (try? String(contentsOfFile: "/tmp/ready-\(port)", encoding: .utf8)) == "yes" { return true }
    var status = 0
    let answered = expectation(description: "answer")
    URLSession.shared.dataTask(with: URL(string: "http://127.0.0.1:\(port)/ready")!) {
      status = ($1 as? HTTPURLResponse)?.statusCode ?? 0
      answered.fulfill()
    }.resume()
    wait(for: [answered], timeout: 60)
    return status == 200
  }
  func at(_ x: Double, _ y: Double) -> XCUICoordinate {
    safari.coordinate(withNormalizedOffset: CGVector(dx: x, dy: y))
  }
  func drag(_ from: (Double, Double), _ to: (Double, Double), _ speed: Double = 500) {
    at(from.0, from.1).press(
      forDuration: 0.02, thenDragTo: at(to.0, to.1),
      withVelocity: XCUIGestureVelocity(CGFloat(speed)), thenHoldForDuration: 0)
  }
  func keep(_ name: String) {
    let picture = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
    picture.name = name
    picture.lifetime = .keepAlways
    add(picture)
  }

  func scroll(port: Int) {
    open("?pattern", port: port)
    keep("top")
    // Down until the controls of Safari shrink, and back until they return.
    for _ in 0..<4 { drag((0.4, 0.7), (0.4, 0.3), 1200) }
    keep("down")
    for _ in 0..<3 {
      drag((0.4, 0.35), (0.4, 0.6), 400)
      drag((0.4, 0.6), (0.4, 0.35), 400)
    }
    keep("turned")
    sleep(1)
    // Sideways, from the page and from under the controls.
    drag((0.7, 0.5), (0.2, 0.5))
    sleep(1)
    drag((0.95, 0.5), (0.4, 0.5))
    sleep(1)
    drag((0.95, 0.6), (0.4, 0.5), 200)
    sleep(1)
    keep("sideways")
  }
  func testScrollBefore() { scroll(port: 4101) }
  func testScrollAfter() { scroll(port: 4100) }

  func testGlobe() {
    open("?software&hdr&globe", port: 4100)
    keep("globe")
    drag((0.4, 0.6), (0.3, 0.4), 300)
    sleep(2)
    keep("panned")
    safari.webViews.firstMatch.pinch(withScale: 2.5, velocity: 2)
    sleep(3)
    keep("pinched")
  }
}
