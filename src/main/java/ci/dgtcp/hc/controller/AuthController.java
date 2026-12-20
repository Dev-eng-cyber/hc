package ci.dgtcp.hc.controller;

import ci.dgtcp.hc.dto.AuthResponse;
import ci.dgtcp.hc.dto.AgentDto;
import ci.dgtcp.hc.dto.AuthenticatedSessionDto;
import ci.dgtcp.hc.dto.ChangePasswordRequest;
import ci.dgtcp.hc.dto.Choose2faRequest;
import ci.dgtcp.hc.dto.LoginRequest;
import ci.dgtcp.hc.dto.Verify2faRequest;
import ci.dgtcp.hc.entity.Agent;
import ci.dgtcp.hc.service.*;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.AuthorityUtils;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;


@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;
    private final SessionHc sessionHc;
    private final ConsoleTokenService consoleTokenService;
    private final TotpService totpService;
    private final JournalService journalService;

    public AuthController(
            AuthService authService, SessionHc sessionHc, ConsoleTokenService consoleTokenService,
            TotpService totpService,
            JournalService journalService) {
        this.authService = authService;
        this.sessionHc = sessionHc;
        this.consoleTokenService = consoleTokenService;
        this.totpService = totpService;
        this.journalService = journalService;
    }

    @GetMapping("/csrf")
    public ResponseEntity<Void> csrf(CsrfToken csrfToken) {
        csrfToken.getToken();
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/session")
    public ResponseEntity<AuthenticatedSessionDto> session(Authentication authentication) {
        if (authentication == null
                || !authentication.isAuthenticated()
                || AuthorityUtils.authorityListToSet(authentication.getAuthorities()).contains("ROLE_ANONYMOUS")) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }

        Agent agent = authService.recupererAgent(authentication.getName());
        boolean admin = "ADMIN_HC".equals(agent.getProfil());
        ConsoleTokenService.Jeton jeton = admin ? consoleTokenService.emettre(agent) : null;
        return ResponseEntity.ok(new AuthenticatedSessionDto(
                AgentDto.de(agent),
                jeton == null ? null : jeton.valeur(),
                jeton == null ? null : jeton.expiresIn()));
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(
            @RequestBody LoginRequest request,
            HttpServletRequest httpRequest) {
        String ip = extraireIp(httpRequest);
        try {
            Agent agent = authService.authentifier(request.getMatricule(), request.getMotDePasse(), ip);
            sessionHc.marquerMotDePasseValide(httpRequest, agent.getMatricule());
            String prochaineEtape = agent.isPremierConnexion() ? "CHOISIR_MOT_DE_PASSE" : "CHOIX_2FA";
            String message = agent.isPremierConnexion()
                    ? "Premiere connexion validee. Veuillez definir votre mot de passe personnel."
                    : "Authentification validee. Veuillez choisir ou verifier votre 2FA.";

            AuthResponse response = new AuthResponse(
                    true,
                    message,
                    agent.getMatricule(),
                    prochaineEtape);
            response.setTotpActif(agent.isTotpActive());
            response.setSmsActif(agent.isSmsActive());
            boolean totpDispo = authService.isTotpDisponible();
            response.setTotpDisponible(totpDispo);
            response.setMethodesDisponibles(totpDispo ? List.of("TOTP") : List.of());
            return ResponseEntity.ok(response);
        } catch (SecurityException ex) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(new AuthResponse(
                    false,
                    ex.getMessage(),
                    request.getMatricule(),
                    null));
        } catch (IllegalArgumentException | IllegalStateException ex) {
            return ResponseEntity.badRequest().body(new AuthResponse(
                    false,
                    ex.getMessage(),
                    request.getMatricule(),
                    null));
        }
    }

    @PostMapping("/change-password")
    public ResponseEntity<AuthResponse> changePassword(
            @RequestBody ChangePasswordRequest request,
            HttpServletRequest httpRequest) {
        String ip = extraireIp(httpRequest);
        try {
            Agent agent = authService.changerMotDePasse(
                    request.getMatricule(),
                    request.getMotDePasseActuel(),
                    request.getNouveauMotDePasse(),
                    ip);
            sessionHc.marquerMotDePasseValide(httpRequest, agent.getMatricule());

            return ResponseEntity.ok(new AuthResponse(
                    true,
                    "Mot de passe personnel enregistre. Veuillez choisir votre methode 2FA.",
                    agent.getMatricule(),
                    "CHOIX_2FA"));
        } catch (SecurityException ex) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(new AuthResponse(
                    false,
                    ex.getMessage(),
                    request.getMatricule(),
                    null));
        } catch (IllegalArgumentException | IllegalStateException ex) {
            return ResponseEntity.badRequest().body(new AuthResponse(
                    false,
                    ex.getMessage(),
                    request.getMatricule(),
                    null));
        }
    }

    @PostMapping("/2fa/choose")
    public ResponseEntity<AuthResponse> choose2fa(
            @RequestBody Choose2faRequest request,
            HttpServletRequest httpRequest) {
        String ip = extraireIp(httpRequest);
        try {
            sessionHc.exigerMotDePasseValide(request.getMatricule());
            Agent agent = authService.verifierEligible2fa(request.getMatricule());
            String methode = request.getMethode() == null ? "" : request.getMethode().trim().toUpperCase();
            boolean veutTotp = "QR_CODE".equals(methode) || "TOTP".equals(methode);

            AuthResponse response = new AuthResponse();
            response.setMatricule(agent.getMatricule());
            response.setProchaineEtape("VERIFIER_2FA");

            // Agent deja enrole en TOTP : SMS interdit, TOTP obligatoire
            if (agent.isTotpActive() && "SMS".equals(methode)) {
                journalService.enregistrer(
                        "2FA_SMS_REFUSE",
                        agent.getMatricule(),
                        agent.getMatricule(),
                        ip,
                        "SMS refuse : TOTP deja actif");

                response.setSucces(false);
                response.setMessage("Votre compte utilise l'application d'authentification (TOTP). Le SMS n'est plus disponible.");
                response.setProchaineEtape("CHOIX_2FA");
                return ResponseEntity.status(HttpStatus.FORBIDDEN).body(response);
            }

            // Agent verrouille sur SMS : TOTP interdit
            if (agent.isSmsActive() && veutTotp) {
                journalService.enregistrer(
                        "2FA_TOTP_REFUSE",
                        agent.getMatricule(),
                        agent.getMatricule(),
                        ip,
                        "TOTP refuse : SMS deja actif");

                response.setSucces(false);
                response.setMessage("Votre compte utilise le code par SMS. L'application d'authentification n'est plus disponible.");
                response.setProchaineEtape("CHOIX_2FA");
                return ResponseEntity.status(HttpStatus.FORBIDDEN).body(response);
            }

            if ("SMS".equals(methode)) {
                response.setSucces(false);
                response.setMessage("Le canal SMS n'est pas configure. Utilisez TOTP ou contactez l'administrateur HC.");
                response.setProchaineEtape("CHOIX_2FA");
                return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(response);
            }

            if (veutTotp) {

                // Agent deja enrole : pas de nouveau QR, on passe directement a la saisie du code
                if (agent.isTotpActive()) {
                    journalService.enregistrer(
                            "2FA_TOTP_DEJA_ACTIF",
                            agent.getMatricule(),
                            agent.getMatricule(),
                            ip,
                            "Saisie du code demandee sans nouveau QR");

                    response.setSucces(true);
                    response.setMessage("TOTP deja configure. Saisissez le code de votre application d'authentification.");
                    response.setOtpAuthUri(null);
                    return ResponseEntity.ok(response);
                }

                // Premier enrolement : genere un secret non actif (stocke en base) et l'URI
                String otpAuthUri = totpService.preparerEnrolement(agent);
                journalService.enregistrer(
                        "2FA_TOTP_PREPARE",
                        agent.getMatricule(),
                        agent.getMatricule(),
                        ip,
                        "URI otpauth generee");

                response.setSucces(true);
                response.setMessage("Scannez le QR Code (URI otpauth) avec Google Authenticator puis saisissez le code.");
                response.setOtpAuthUri(otpAuthUri);
                return ResponseEntity.ok(response);
            }

            response.setSucces(false);
            response.setProchaineEtape(null);
            response.setMessage("Methode 2FA invalide. Utilisez SMS ou QR_CODE.");
            return ResponseEntity.badRequest().body(response);

        } catch (SecurityException ex) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(new AuthResponse(
                    false, ex.getMessage(), request.getMatricule(), "LOGIN"));
        } catch (IllegalArgumentException | IllegalStateException ex) {
            return ResponseEntity.badRequest().body(new AuthResponse(
                    false,
                    ex.getMessage(),
                    request.getMatricule(),
                    null));
        }
    }

    @PostMapping("/2fa/verify")
    public ResponseEntity<AuthResponse> verify2fa(
            @RequestBody Verify2faRequest request,
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse) {
        String ip = extraireIp(httpRequest);
        try {
            sessionHc.exigerMotDePasseValide(request.getMatricule());

            boolean valide = authService.verifierCode2fa(request.getMatricule(), request.getCode(), ip);
            if (!valide) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(new AuthResponse(
                        false, "Code 2FA invalide ou expire.", request.getMatricule(), "VERIFIER_2FA"));
            }

            String redirectUrl = sessionHc.ouvrirSession(httpRequest, httpResponse, request.getMatricule());
            AuthResponse response = new AuthResponse(
                    true, "Connexion et double authentification reussies.", request.getMatricule(), "AUTHENTIFIE");
            response.setRedirectUrl(redirectUrl);
            Agent agent = authService.recupererAgent(request.getMatricule());
            boolean admin = "ADMIN_HC".equals(agent.getProfil());
            response.setProfil(agent.getProfil());
            response.setAdmin(admin);
            response.setDestination(admin ? "CONSOLE_ADMIN" : "APPLICATION");

            // Jeton de la console d'administration : réservé à l'administrateur
            if (admin) {
                ConsoleTokenService.Jeton jeton = consoleTokenService.emettre(agent);
                response.setAccessToken(jeton.valeur());
                response.setExpiresIn(jeton.expiresIn());
            }
            return ResponseEntity.ok(response);

        } catch (SecurityException ex) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(new AuthResponse(
                    false, ex.getMessage(), request.getMatricule(), "LOGIN"));
        } catch (IllegalArgumentException | IllegalStateException ex) {
            return ResponseEntity.badRequest().body(new AuthResponse(
                    false, ex.getMessage(), request.getMatricule(), null));
        }
    }

    private String extraireIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }
}