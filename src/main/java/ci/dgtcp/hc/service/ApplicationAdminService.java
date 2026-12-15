package ci.dgtcp.hc.service;

import ci.dgtcp.hc.dto.ApplicationDto;
import ci.dgtcp.hc.dto.ApplicationSecretDto;
import ci.dgtcp.hc.dto.CreationApplicationRequest;
import ci.dgtcp.hc.dto.ModificationApplicationRequest;
import ci.dgtcp.hc.entity.ApplicationCliente;
import ci.dgtcp.hc.entity.StatutApplication;
import ci.dgtcp.hc.repository.ApplicationClienteRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.net.URI;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class ApplicationAdminService {

    private static final Set<String> SCOPES_AUTORISES = Set.of("openid", "profile", "habilitations");
    private static final int LONGUEUR_SECRET_OCTETS = 32;

    private final ApplicationClienteRepository applicationRepository;
    private final PasswordEncoder passwordEncoder;
    private final JournalService journalService;
    private final SecureRandom random = new SecureRandom();

    @Transactional
    public ApplicationSecretDto creer(CreationApplicationRequest req, String admin, String ip) {
        if (req == null || vide(req.code()) || vide(req.nom())
                || req.redirectUris() == null || req.redirectUris().isEmpty()) {
            throw new IllegalArgumentException("Code, nom et au moins une adresse de redirection sont obligatoires.");
        }
        String code = req.code().trim().toUpperCase();
        if (!code.matches("[A-Z0-9_-]{2,30}")) {
            throw new IllegalArgumentException("Le code doit contenir 2 à 30 caractères : lettres, chiffres, tiret ou souligné.");
        }
        if (applicationRepository.findByCode(code).isPresent()) {
            throw new IllegalArgumentException("Une application porte déjà le code " + code + ".");
        }
        String clientId = code.toLowerCase().replaceAll("[^a-z0-9-]", "-");
        if (applicationRepository.findByClientId(clientId).isPresent()) {
            throw new IllegalArgumentException("Identifiant client déjà utilisé : " + clientId + ".");
        }

        Set<String> redirections = new LinkedHashSet<>();
        for (String uri : req.redirectUris()) {
            redirections.add(validerRedirection(uri));
        }
        Set<String> scopes = new LinkedHashSet<>();
        scopes.add("openid");
        if (req.scopes() != null) {
            for (String s : req.scopes()) {
                if (vide(s)) continue;
                String scope = s.trim();
                if (!SCOPES_AUTORISES.contains(scope)) {
                    throw new IllegalArgumentException("Portée non autorisée : " + scope
                            + " (autorisées : openid, profile, habilitations).");
                }
                scopes.add(scope);
            }
        }

        String secret = genererSecret();

        ApplicationCliente app = new ApplicationCliente();
        app.setClientId(clientId);
        app.setCode(code);
        app.setNom(req.nom().trim());
        app.setReferent(vide(req.referent()) ? null : req.referent().trim());
        app.setPostLogoutRedirectUri(vide(req.postLogoutRedirectUri()) ? null
                : validerRedirection(req.postLogoutRedirectUri()));
        app.setClientSecretHash(passwordEncoder.encode(secret));   // RG-12
        app.setStatut(StatutApplication.ACTIF);
        app.getRedirectUris().addAll(redirections);
        app.getScopes().addAll(scopes);

        ApplicationCliente sauvee = applicationRepository.save(app);
        journalService.enregistrer("APPLICATION_CREEE", admin, admin, ip,
                code + " / client_id=" + clientId);
        return ApplicationSecretDto.de(ApplicationDto.de(sauvee), secret);
    }

    @Transactional
    public ApplicationDto suspendre(Long id, String admin, String ip) {
        ApplicationCliente app = trouver(id);
        app.setStatut(StatutApplication.SUSPENDU);
        journalService.enregistrer("APPLICATION_SUSPENDUE", admin, admin, ip, app.getCode());
        return ApplicationDto.de(applicationRepository.save(app));
    }

    @Transactional
    public ApplicationDto reactiver(Long id, String admin, String ip) {
        ApplicationCliente app = trouver(id);
        app.setStatut(StatutApplication.ACTIF);
        journalService.enregistrer("APPLICATION_REACTIVEE", admin, admin, ip, app.getCode());
        return ApplicationDto.de(applicationRepository.save(app));
    }

    @Transactional
    public ApplicationSecretDto regenererSecret(Long id, String admin, String ip) {
        ApplicationCliente app = trouver(id);
        String secret = genererSecret();
        app.setClientSecretHash(passwordEncoder.encode(secret));
        ApplicationCliente sauvee = applicationRepository.save(app);
        journalService.enregistrer("APPLICATION_SECRET_REGENERE", admin, admin, ip, app.getCode());
        return ApplicationSecretDto.de(ApplicationDto.de(sauvee), secret);
    }

    @Transactional
    public ApplicationDto modifier(Long id, ModificationApplicationRequest req, String admin, String ip) {
        ApplicationCliente app = trouver(id);
        if (req == null || vide(req.nom())
                || req.redirectUris() == null || req.redirectUris().isEmpty()) {
            throw new IllegalArgumentException("Nom et au moins une adresse de redirection sont obligatoires.");
        }

        Set<String> redirections = new LinkedHashSet<>();
        for (String uri : req.redirectUris()) {
            redirections.add(validerRedirection(uri));
        }
        Set<String> scopes = new LinkedHashSet<>();
        scopes.add("openid");
        if (req.scopes() != null) {
            for (String s : req.scopes()) {
                if (vide(s)) continue;
                String scope = s.trim();
                if (!SCOPES_AUTORISES.contains(scope)) {
                    throw new IllegalArgumentException("Portée non autorisée : " + scope
                            + " (autorisées : openid, profile, habilitations).");
                }
                scopes.add(scope);
            }
        }

        app.setNom(req.nom().trim());
        app.setReferent(vide(req.referent()) ? null : req.referent().trim());
        app.setPostLogoutRedirectUri(vide(req.postLogoutRedirectUri()) ? null
                : validerRedirection(req.postLogoutRedirectUri()));
        app.getRedirectUris().clear();
        app.getRedirectUris().addAll(redirections);
        app.getScopes().clear();
        app.getScopes().addAll(scopes);

        ApplicationCliente sauvee = applicationRepository.saveAndFlush(app);
        journalService.enregistrer("APPLICATION_MODIFIEE", admin, admin, ip, app.getCode());
        return ApplicationDto.de(sauvee);
    }

    @Transactional(readOnly = true)
    public List<ApplicationDto> lister() {
        return applicationRepository.findAll().stream().map(ApplicationDto::de).toList();
    }

    @Transactional(readOnly = true)
    public ApplicationDto detail(Long id) {
        return ApplicationDto.de(trouver(id));
    }

    // ---------- utilitaires ----------

    private ApplicationCliente trouver(Long id) {
        return applicationRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Application inconnue : " + id));
    }

    private String genererSecret() {
        byte[] octets = new byte[LONGUEUR_SECRET_OCTETS];
        random.nextBytes(octets);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(octets);
    }

    private static String validerRedirection(String brut) {
        if (vide(brut)) {
            throw new IllegalArgumentException("Adresse de redirection vide.");
        }
        String s = brut.trim();
        try {
            URI uri = new URI(s);
            String schema = uri.getScheme();
            String hote = uri.getHost();
            boolean local = "localhost".equalsIgnoreCase(hote) || "127.0.0.1".equals(hote);
            boolean ok = hote != null && uri.getFragment() == null && !s.contains("*")
                    && ("https".equalsIgnoreCase(schema) || ("http".equalsIgnoreCase(schema) && local));
            if (!ok) {
                throw new IllegalArgumentException("Adresse de redirection refusée : " + s
                        + " (https obligatoire, http seulement pour localhost / 127.0.0.1, ni joker ni fragment).");
            }
            return s;
        } catch (java.net.URISyntaxException e) {
            throw new IllegalArgumentException("Adresse de redirection invalide : " + s);
        }
    }

    private static boolean vide(String s) {
        return s == null || s.isBlank();
    }
}