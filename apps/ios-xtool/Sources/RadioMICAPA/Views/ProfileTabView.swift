import SwiftUI

struct ProfileTabView: View {
    @Environment(AuthManager.self) private var auth
    @Environment(RadioAudioManager.self) private var audio
    @Environment(\.openURL) private var openURL

    @State private var isRegister = false
    @State private var name = ""
    @State private var phone = ""
    @State private var email = ""
    @State private var password = ""
    @State private var serverURL = APIClient.shared.baseURLString
    @State private var serverStatus: String?
    @State private var feedback: String?
    @State private var errorMessage: String?
    @State private var submitting = false
    @State private var showDeleteConfirm = false

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(spacing: 14) {
                    contactCard

                    if let feedback {
                        Text(feedback)
                            .font(.footnote)
                            .foregroundStyle(Color(red: 6 / 255, green: 95 / 255, blue: 70 / 255))
                            .padding(12)
                            .frame(maxWidth: .infinity, alignment: .leading)
                            .background(Color.green.opacity(0.12), in: RoundedRectangle(cornerRadius: 12))
                    }

                    if let errorMessage {
                        Text(errorMessage)
                            .font(.footnote)
                            .foregroundStyle(Color(red: 153 / 255, green: 27 / 255, blue: 27 / 255))
                            .padding(12)
                            .frame(maxWidth: .infinity, alignment: .leading)
                            .background(Color.red.opacity(0.12), in: RoundedRectangle(cornerRadius: 12))
                    }

                    if auth.isLoading {
                        ProgressView().padding()
                    } else if let user = auth.user {
                        signedInSection(user: user)
                    } else {
                        authFormSection
                    }

                    serverConfigCard
                }
                .padding(16)
                .padding(.bottom, 80)
            }
            .background(MICAPAColor.cream)
            .navigationTitle("Perfil y Contacto")
            .navigationBarTitleDisplayMode(.inline)
        }
        .alert("Eliminar mi cuenta", isPresented: $showDeleteConfirm) {
            Button("Cancelar", role: .cancel) {}
            Button("Eliminar permanentemente", role: .destructive) {
                Task { await performDeleteAccount() }
            }
        } message: {
            Text("Esta acción borrará tus datos de forma permanente. Podrás seguir escuchando Radio MICAPA sin cuenta.")
        }
    }

    private var contactCard: some View {
        VStack(alignment: .leading, spacing: 10) {
            Text("Ministerio el Camino de la Palabra")
                .font(.headline)
                .foregroundStyle(MICAPAColor.navy)
            Text(audio.station.address ?? "Comayagua, Honduras")
                .font(.subheadline)
                .foregroundStyle(MICAPAColor.mutedText)

            HStack(spacing: 10) {
                if let wa = audio.station.whatsapp,
                   let waURL = AdActionHelper.buildURL(
                       actionType: "WHATSAPP",
                       actionValue: wa,
                       message: "Hola, escribo desde la app iOS de Radio MICAPA"
                   ) {
                    Button {
                        openURL(waURL)
                    } label: {
                        Text("WhatsApp")
                            .font(.subheadline.weight(.bold))
                            .foregroundStyle(MICAPAColor.white)
                            .frame(maxWidth: .infinity, minHeight: 44)
                            .background(MICAPAColor.blue, in: RoundedRectangle(cornerRadius: 10))
                    }
                }

                if let tel = audio.station.phone,
                   let telURL = AdActionHelper.buildURL(actionType: "PHONE", actionValue: tel) {
                    Button {
                        openURL(telURL)
                    } label: {
                        Text("Llamar")
                            .font(.subheadline.weight(.bold))
                            .foregroundStyle(MICAPAColor.navy)
                            .frame(maxWidth: .infinity, minHeight: 44)
                            .background(MICAPAColor.white, in: RoundedRectangle(cornerRadius: 10))
                            .overlay(
                                RoundedRectangle(cornerRadius: 10)
                                    .stroke(MICAPAColor.border, lineWidth: 1)
                            )
                    }
                }
            }
        }
        .padding(16)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(MICAPAColor.white, in: RoundedRectangle(cornerRadius: 14))
        .overlay(RoundedRectangle(cornerRadius: 14).stroke(MICAPAColor.border, lineWidth: 1))
    }

    private func signedInSection(user: PublicUser) -> some View {
        VStack(spacing: 14) {
            VStack(alignment: .leading, spacing: 8) {
                Text(user.name)
                    .font(.headline)
                    .foregroundStyle(MICAPAColor.navy)
                Text(user.email)
                    .font(.subheadline)
                    .foregroundStyle(MICAPAColor.mutedText)
                Text("Rol: \(user.role)")
                    .font(.caption.weight(.bold))
                    .foregroundStyle(MICAPAColor.blue)

                Button {
                    auth.signOut()
                    feedback = "Sesión cerrada."
                } label: {
                    Text("Cerrar sesión")
                        .font(.subheadline.weight(.bold))
                        .foregroundStyle(MICAPAColor.navy)
                        .frame(maxWidth: .infinity, minHeight: 44)
                        .background(MICAPAColor.white, in: RoundedRectangle(cornerRadius: 10))
                        .overlay(
                            RoundedRectangle(cornerRadius: 10)
                                .stroke(MICAPAColor.border, lineWidth: 1)
                        )
                }
                .padding(.top, 4)
            }
            .padding(16)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(MICAPAColor.white, in: RoundedRectangle(cornerRadius: 14))
            .overlay(RoundedRectangle(cornerRadius: 14).stroke(MICAPAColor.border, lineWidth: 1))

            VStack(alignment: .leading, spacing: 10) {
                Text("Zona de cuenta")
                    .font(.subheadline.weight(.bold))
                    .foregroundStyle(Color(red: 153 / 255, green: 27 / 255, blue: 27 / 255))
                Text("Puedes eliminar tu cuenta de oyente en cualquier momento.")
                    .font(.caption)
                    .foregroundStyle(Color(red: 127 / 255, green: 29 / 255, blue: 29 / 255))

                Button(role: .destructive) {
                    showDeleteConfirm = true
                } label: {
                    Text("Eliminar mi cuenta")
                        .font(.subheadline.weight(.bold))
                        .foregroundStyle(MICAPAColor.white)
                        .frame(maxWidth: .infinity, minHeight: 44)
                        .background(Color.red, in: RoundedRectangle(cornerRadius: 10))
                }
                .disabled(submitting)
            }
            .padding(16)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(Color.red.opacity(0.08), in: RoundedRectangle(cornerRadius: 14))
            .overlay(RoundedRectangle(cornerRadius: 14).stroke(Color.red.opacity(0.25), lineWidth: 1))
        }
    }

    private var authFormSection: some View {
        VStack(alignment: .leading, spacing: 10) {
            Text("Cuenta opcional de oyente")
                .font(.headline)
                .foregroundStyle(MICAPAColor.navy)
            Text("No necesitas iniciar sesión para escuchar la radio ni ver eventos y mensajes.")
                .font(.caption)
                .foregroundStyle(MICAPAColor.mutedText)

            Picker("Modo", selection: $isRegister) {
                Text("Iniciar sesión").tag(false)
                Text("Crear cuenta").tag(true)
            }
            .pickerStyle(.segmented)

            if isRegister {
                TextField("Nombre completo", text: $name)
                    .textFieldStyle(.roundedBorder)
                TextField("Teléfono (opcional)", text: $phone)
                    .textFieldStyle(.roundedBorder)
                    .keyboardType(.phonePad)
            }

            TextField("tu-correo@ejemplo.com", text: $email)
                .textFieldStyle(.roundedBorder)
                .textInputAutocapitalization(.never)
                .keyboardType(.emailAddress)
            SecureField("Contraseña", text: $password)
                .textFieldStyle(.roundedBorder)

            Button {
                Task { await submitAuth() }
            } label: {
                Text(submitting ? "Procesando..." : (isRegister ? "Registrarme" : "Ingresar"))
                    .font(.subheadline.weight(.bold))
                    .foregroundStyle(MICAPAColor.white)
                    .frame(maxWidth: .infinity, minHeight: 44)
                    .background(MICAPAColor.blue, in: RoundedRectangle(cornerRadius: 10))
            }
            .disabled(submitting)
        }
        .padding(16)
        .background(MICAPAColor.white, in: RoundedRectangle(cornerRadius: 14))
        .overlay(RoundedRectangle(cornerRadius: 14).stroke(MICAPAColor.border, lineWidth: 1))
    }

    private var serverConfigCard: some View {
        VStack(alignment: .leading, spacing: 10) {
            Text("Servidor Backend API")
                .font(.subheadline.weight(.bold))
                .foregroundStyle(MICAPAColor.navy)
            TextField("http://10.0.1.16:3000", text: $serverURL)
                .textFieldStyle(.roundedBorder)
                .textInputAutocapitalization(.never)
                .keyboardType(.URL)

            HStack(spacing: 10) {
                Button("Guardar y probar") {
                    Task {
                        APIClient.shared.baseURLString = serverURL
                        let ok = await APIClient.shared.checkHealth()
                        serverStatus = ok
                            ? "Conectado a \(APIClient.shared.baseURLString)"
                            : "Sin respuesta en \(APIClient.shared.baseURLString) (la radio en vivo sigue funcionando)."
                        if ok {
                            await audio.refreshStationAndMetadata()
                        }
                    }
                }
                .font(.caption.weight(.bold))
                .foregroundStyle(MICAPAColor.white)
                .padding(.horizontal, 14)
                .frame(minHeight: 44)
                .background(MICAPAColor.navy, in: RoundedRectangle(cornerRadius: 10))
            }

            if let serverStatus {
                Text(serverStatus)
                    .font(.caption)
                    .foregroundStyle(MICAPAColor.mutedText)
            }
        }
        .padding(16)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(MICAPAColor.white, in: RoundedRectangle(cornerRadius: 14))
        .overlay(RoundedRectangle(cornerRadius: 14).stroke(MICAPAColor.border, lineWidth: 1))
    }

    private func submitAuth() async {
        errorMessage = nil
        feedback = nil
        submitting = true
        defer { submitting = false }

        do {
            if isRegister {
                try await auth.signUp(
                    name: name.trimmingCharacters(in: .whitespaces),
                    email: email.trimmingCharacters(in: .whitespaces),
                    password: password,
                    phone: phone.trimmingCharacters(in: .whitespaces).isEmpty ? nil : phone
                )
            } else {
                try await auth.signIn(
                    email: email.trimmingCharacters(in: .whitespaces),
                    password: password
                )
            }
            password = ""
            feedback = "Sesión iniciada correctamente."
        } catch {
            errorMessage = error.localizedDescription
        }
    }

    private func performDeleteAccount() async {
        errorMessage = nil
        feedback = nil
        submitting = true
        defer { submitting = false }

        do {
            try await auth.deleteAccount()
            feedback = "Tu cuenta fue eliminada permanentemente."
        } catch {
            errorMessage = error.localizedDescription
        }
    }
}
