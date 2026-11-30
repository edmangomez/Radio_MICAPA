import SwiftUI
import UIKit

enum MICAPAColor {
    private static func adaptive(light: UIColor, dark: UIColor) -> Color {
        Color(UIColor { traits in
            traits.userInterfaceStyle == .dark ? dark : light
        })
    }

    static let navy = Color(red: 11 / 255, green: 20 / 255, blue: 38 / 255)
    static let navyElevated = Color(red: 19 / 255, green: 34 / 255, blue: 62 / 255)
    static let royalBlue = Color(red: 11 / 255, green: 59 / 255, blue: 140 / 255)
    static let royalBlueLight = Color(red: 13 / 255, green: 75 / 255, blue: 168 / 255)
    static let blue = Color(red: 0 / 255, green: 85 / 255, blue: 164 / 255)
    static let amber = Color(red: 245 / 255, green: 158 / 255, blue: 11 / 255)
    static let orange = Color(red: 240 / 255, green: 110 / 255, blue: 0 / 255)
    static let white = Color.white
    static let cream = Color(red: 253 / 255, green: 251 / 255, blue: 247 / 255)

    // Adaptive light/dark surface and text tokens
    static let canvas = adaptive(
        light: UIColor(red: 242 / 255, green: 246 / 255, blue: 252 / 255, alpha: 1),
        dark: UIColor(red: 8 / 255, green: 17 / 255, blue: 33 / 255, alpha: 1)
    )
    static let canvasShape = adaptive(
        light: UIColor(red: 229 / 255, green: 238 / 255, blue: 249 / 255, alpha: 0.65),
        dark: UIColor(red: 24 / 255, green: 48 / 255, blue: 92 / 255, alpha: 0.45)
    )
    static let card = adaptive(
        light: UIColor.white,
        dark: UIColor(red: 17 / 255, green: 29 / 255, blue: 51 / 255, alpha: 1)
    )
    static let cardSecondary = adaptive(
        light: UIColor(red: 241 / 255, green: 245 / 255, blue: 249 / 255, alpha: 1),
        dark: UIColor(red: 24 / 255, green: 39 / 255, blue: 68 / 255, alpha: 1)
    )
    static let textPrimary = adaptive(
        light: UIColor(red: 11 / 255, green: 20 / 255, blue: 38 / 255, alpha: 1),
        dark: UIColor(red: 241 / 255, green: 245 / 255, blue: 249 / 255, alpha: 1)
    )
    static let headingBlue = adaptive(
        light: UIColor(red: 11 / 255, green: 59 / 255, blue: 140 / 255, alpha: 1),
        dark: UIColor(red: 124 / 255, green: 179 / 255, blue: 255 / 255, alpha: 1)
    )
    static let softBlue = adaptive(
        light: UIColor(red: 232 / 255, green: 240 / 255, blue: 252 / 255, alpha: 1),
        dark: UIColor(red: 27 / 255, green: 46 / 255, blue: 84 / 255, alpha: 1)
    )
    static let border = adaptive(
        light: UIColor(red: 228 / 255, green: 236 / 255, blue: 247 / 255, alpha: 1),
        dark: UIColor(red: 34 / 255, green: 53 / 255, blue: 87 / 255, alpha: 1)
    )
    static let divider = adaptive(
        light: UIColor(red: 236 / 255, green: 241 / 255, blue: 248 / 255, alpha: 1),
        dark: UIColor(red: 30 / 255, green: 47 / 255, blue: 77 / 255, alpha: 1)
    )
    static let mutedText = adaptive(
        light: UIColor(red: 71 / 255, green: 85 / 255, blue: 105 / 255, alpha: 1),
        dark: UIColor(red: 148 / 255, green: 163 / 255, blue: 184 / 255, alpha: 1)
    )
    static let cardShadow = adaptive(
        light: UIColor(red: 11 / 255, green: 59 / 255, blue: 140 / 255, alpha: 0.08),
        dark: UIColor(red: 0, green: 0, blue: 0, alpha: 0.45)
    )
    static let dockBg = adaptive(
        light: UIColor(red: 11 / 255, green: 59 / 255, blue: 140 / 255, alpha: 1),
        dark: UIColor(red: 13 / 255, green: 37 / 255, blue: 84 / 255, alpha: 1)
    )
}

struct MICAPACanvasBackground: View {
    var body: some View {
        ZStack {
            MICAPAColor.canvas
            Circle()
                .fill(MICAPAColor.canvasShape)
                .frame(width: 340, height: 340)
                .offset(x: -130, y: -260)
            RoundedRectangle(cornerRadius: 64)
                .fill(MICAPAColor.canvasShape.opacity(0.8))
                .frame(width: 320, height: 320)
                .rotationEffect(.degrees(22))
                .offset(x: 150, y: 240)
        }
        .ignoresSafeArea()
    }
}

struct MICAPAHeaderCard: View {
    let title: String
    let subtitle: String?
    let onBellTap: () -> Void

    init(title: String, subtitle: String? = nil, onBellTap: @escaping () -> Void) {
        self.title = title
        self.subtitle = subtitle
        self.onBellTap = onBellTap
    }

    var body: some View {
        HStack(spacing: 12) {
            VStack(alignment: .leading, spacing: 2) {
                Text(title)
                    .font(.subheadline.weight(.heavy))
                    .foregroundStyle(MICAPAColor.headingBlue)
                    .tracking(0.4)
                if let subtitle, !subtitle.isEmpty {
                    Text(subtitle)
                        .font(.caption)
                        .foregroundStyle(MICAPAColor.mutedText)
                        .lineLimit(1)
                }
            }

            Spacer()

            NotificationBellButton(style: .lightCard, action: onBellTap)
        }
        .padding(.leading, 18)
        .padding(.trailing, 14)
        .padding(.vertical, 12)
        .background(MICAPAColor.card)
        .overlay(alignment: .leading) {
            MICAPAColor.orange
                .frame(width: 4)
        }
        .clipShape(RoundedRectangle(cornerRadius: 18))
        .overlay(
            RoundedRectangle(cornerRadius: 18)
                .stroke(MICAPAColor.border, lineWidth: 1)
        )
        .shadow(color: MICAPAColor.cardShadow, radius: 12, x: 0, y: 5)
        .fixedSize(horizontal: false, vertical: true)
    }
}

struct CategoryStyle: Sendable {
    let accent: Color
    let softBg: Color
    let border: Color
    let text: Color
    let icon: String
    let label: String
    let shortLabel: String

    private static func dynamic(light: UIColor, dark: UIColor) -> Color {
        Color(UIColor { traits in
            traits.userInterfaceStyle == .dark ? dark : light
        })
    }

    static func forKey(_ raw: String?) -> CategoryStyle {
        switch raw {
        case "EVENT":
            return CategoryStyle(
                accent: Color(red: 0 / 255, green: 85 / 255, blue: 164 / 255),
                softBg: dynamic(
                    light: UIColor(red: 219 / 255, green: 234 / 255, blue: 254 / 255, alpha: 1),
                    dark: UIColor(red: 30 / 255, green: 58 / 255, blue: 138 / 255, alpha: 0.35)
                ),
                border: dynamic(
                    light: UIColor(red: 147 / 255, green: 197 / 255, blue: 253 / 255, alpha: 1),
                    dark: UIColor(red: 59 / 255, green: 130 / 255, blue: 246 / 255, alpha: 0.45)
                ),
                text: dynamic(
                    light: UIColor(red: 0 / 255, green: 85 / 255, blue: 164 / 255, alpha: 1),
                    dark: UIColor(red: 147 / 255, green: 197 / 255, blue: 253 / 255, alpha: 1)
                ),
                icon: "calendar",
                label: "Evento",
                shortLabel: "Evento"
            )
        case "WEEKLY_ACTIVITY":
            return CategoryStyle(
                accent: Color(red: 4 / 255, green: 120 / 255, blue: 87 / 255),
                softBg: dynamic(
                    light: UIColor(red: 209 / 255, green: 250 / 255, blue: 229 / 255, alpha: 1),
                    dark: UIColor(red: 6 / 255, green: 78 / 255, blue: 59 / 255, alpha: 0.45)
                ),
                border: dynamic(
                    light: UIColor(red: 110 / 255, green: 231 / 255, blue: 183 / 255, alpha: 1),
                    dark: UIColor(red: 16 / 255, green: 185 / 255, blue: 129 / 255, alpha: 0.45)
                ),
                text: dynamic(
                    light: UIColor(red: 4 / 255, green: 120 / 255, blue: 87 / 255, alpha: 1),
                    dark: UIColor(red: 110 / 255, green: 231 / 255, blue: 183 / 255, alpha: 1)
                ),
                icon: "repeat",
                label: "Actividad semanal",
                shortLabel: "Actividad"
            )
        case "NOTICE":
            return CategoryStyle(
                accent: Color(red: 217 / 255, green: 119 / 255, blue: 6 / 255),
                softBg: dynamic(
                    light: UIColor(red: 254 / 255, green: 243 / 255, blue: 199 / 255, alpha: 1),
                    dark: UIColor(red: 120 / 255, green: 53 / 255, blue: 15 / 255, alpha: 0.45)
                ),
                border: dynamic(
                    light: UIColor(red: 252 / 255, green: 211 / 255, blue: 77 / 255, alpha: 1),
                    dark: UIColor(red: 245 / 255, green: 158 / 255, blue: 11 / 255, alpha: 0.45)
                ),
                text: dynamic(
                    light: UIColor(red: 180 / 255, green: 83 / 255, blue: 9 / 255, alpha: 1),
                    dark: UIColor(red: 252 / 255, green: 211 / 255, blue: 77 / 255, alpha: 1)
                ),
                icon: "megaphone.fill",
                label: "Aviso",
                shortLabel: "Aviso"
            )
        case "MESSAGE":
            return CategoryStyle(
                accent: Color(red: 109 / 255, green: 40 / 255, blue: 217 / 255),
                softBg: dynamic(
                    light: UIColor(red: 237 / 255, green: 233 / 255, blue: 254 / 255, alpha: 1),
                    dark: UIColor(red: 76 / 255, green: 29 / 255, blue: 149 / 255, alpha: 0.45)
                ),
                border: dynamic(
                    light: UIColor(red: 196 / 255, green: 181 / 255, blue: 253 / 255, alpha: 1),
                    dark: UIColor(red: 139 / 255, green: 92 / 255, blue: 246 / 255, alpha: 0.45)
                ),
                text: dynamic(
                    light: UIColor(red: 109 / 255, green: 40 / 255, blue: 217 / 255, alpha: 1),
                    dark: UIColor(red: 196 / 255, green: 181 / 255, blue: 253 / 255, alpha: 1)
                ),
                icon: "book.fill",
                label: "Mensaje del Pastor",
                shortLabel: "Mensaje"
            )
        default:
            return CategoryStyle(
                accent: Color(red: 51 / 255, green: 65 / 255, blue: 85 / 255),
                softBg: dynamic(
                    light: UIColor(red: 226 / 255, green: 232 / 255, blue: 240 / 255, alpha: 1),
                    dark: UIColor(red: 30 / 255, green: 41 / 255, blue: 59 / 255, alpha: 0.85)
                ),
                border: dynamic(
                    light: UIColor(red: 203 / 255, green: 213 / 255, blue: 225 / 255, alpha: 1),
                    dark: UIColor(red: 71 / 255, green: 85 / 255, blue: 105 / 255, alpha: 0.6)
                ),
                text: dynamic(
                    light: UIColor(red: 51 / 255, green: 65 / 255, blue: 85 / 255, alpha: 1),
                    dark: UIColor(red: 203 / 255, green: 213 / 255, blue: 225 / 255, alpha: 1)
                ),
                icon: "bell.fill",
                label: "Notificación Push",
                shortLabel: "Push"
            )
        }
    }
}
