import SwiftUI

@main
struct RadioMICAPAApp: App {
    @State private var audio = RadioAudioManager()
    @State private var auth = AuthManager()

    var body: some Scene {
        WindowGroup {
            RootTabView()
                .environment(audio)
                .environment(auth)
        }
    }
}
