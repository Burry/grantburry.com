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
    // Around the hero, and then further down, slowly and quickly.
    drag(0.7, 0.4, 500)
    for _ in 0..<3 {
      drag(0.35, 0.6, 400)
      drag(0.6, 0.3, 400)
    }
    for _ in 0..<2 { drag(0.7, 0.25, 1400) }
    for _ in 0..<3 {
      drag(0.3, 0.7, 1200)
      drag(0.7, 0.3, 1200)
    }
    for _ in 0..<3 { drag(0.7, 0.25, 1400) }
    let picture = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
    picture.lifetime = .keepAlways
    add(picture)
  }
}
