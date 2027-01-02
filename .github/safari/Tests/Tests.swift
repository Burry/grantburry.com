import XCTest

final class Tests: XCTestCase {
  let safari = XCUIApplication(bundleIdentifier: "com.apple.mobilesafari")

  func drag(_ from: Double, _ to: Double, _ speed: Double) {
    let start = safari.coordinate(withNormalizedOffset: CGVector(dx: 0.35, dy: from))
    let end = safari.coordinate(withNormalizedOffset: CGVector(dx: 0.35, dy: to))
    start.press(
      forDuration: 0.01, thenDragTo: end,
      withVelocity: XCUIGestureVelocity(CGFloat(speed)), thenHoldForDuration: 0)
  }

  func testScroll() {
    safari.activate()
    for _ in 0..<3 { drag(0.7, 0.25, 1400) }
    for _ in 0..<3 {
      drag(0.3, 0.65, 500)
      drag(0.65, 0.3, 500)
    }
    for _ in 0..<2 {
      drag(0.3, 0.7, 1500)
      drag(0.7, 0.3, 1500)
    }
    let picture = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
    picture.lifetime = .keepAlways
    add(picture)
  }
}
