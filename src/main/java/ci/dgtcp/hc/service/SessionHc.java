package ci.dgtcp.hc.service;

import ci.dgtcp.hc.config.HcProperties;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.FactorGrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.savedrequest.HttpSessionRequestCache;
import org.springframework.security.web.savedrequest.RequestCache;
import org.springframework.security.web.savedrequest.SavedRequest;
import org.springframework.stereotype.Component;

import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

import ci.dgtcp.hc.repository.AgentRepository;

@Component
@RequiredArgsConstructor
public class SessionHc {

    private static final String ATTR_MDP_OK = "hc.mdp.ok";
    private static final String ATTR_MDP_INSTANT = "hc.mdp.instant";

    private final HcProperties props;
    private final AgentRepository agentRepository;
    private final SecurityContextRepository contextRepository = new HttpSessionSecurityContextRepository();
    private final RequestCache requestCache = new HttpSessionRequestCache();

    private static String normaliser(String matricule) {
        return matricule == null ? "" : matricule.trim().toUpperCase();
    }

    /** Etape 1 reussie (mot de passe juste) : on le retient, avec l'heure, dans la session. */
    public void marquerMotDePasseValide(HttpServletRequest req, String matricule) {
        HttpSession session = req.getSession(true);
        req.changeSessionId();                                   // contre la fixation de session
        session.setMaxInactiveInterval((int) props.session().inactiviteMax().toSeconds()); // RG-08
        session.setAttribute(ATTR_MDP_OK, normaliser(matricule));
        session.setAttribute(ATTR_MDP_INSTANT, Instant.now());
    }

    /** choose et verify exigent un mot de passe valide dans CETTE session. */
    public void exigerMotDePasseValide(String matricule) {
        HttpServletRequest req =
                ((ServletRequestAttributes) RequestContextHolder.currentRequestAttributes()).getRequest();
        HttpSession session = req.getSession(false);
        Object valeur = session == null ? null : session.getAttribute(ATTR_MDP_OK);
        if (valeur == null || !valeur.equals(normaliser(matricule))) {
            throw new SecurityException("Session expiree ou absente. Reconnectez-vous.");
        }
    }

    /**
     * Deux facteurs valides : on ouvre la session de l'agent avec ses deux facteurs dates,
     * et on renvoie l'adresse de la demande /oauth2/authorize d'origine (ou null).
     */
    public String ouvrirSession(HttpServletRequest req, HttpServletResponse res, String matricule) {
        String m = normaliser(matricule);

        HttpSession session = req.getSession(false);
        Object memorise = session == null ? null : session.getAttribute(ATTR_MDP_INSTANT);
        Instant instantMotDePasse = memorise instanceof Instant i ? i : Instant.now();
        Instant instantSms = Instant.now();

        List<GrantedAuthority> autorites = new ArrayList<>();
        autorites.add(new SimpleGrantedAuthority("ROLE_AGENT"));
        agentRepository.findById(m)
                .filter(a -> "ADMIN_HC".equalsIgnoreCase(a.getProfil()))
                .ifPresent(a -> autorites.add(new SimpleGrantedAuthority("ROLE_ADMIN_HC")));
        autorites.add(FactorGrantedAuthority.withAuthority(FactorGrantedAuthority.PASSWORD_AUTHORITY)
                .issuedAt(instantMotDePasse).build());
        autorites.add(FactorGrantedAuthority.withAuthority(FactorGrantedAuthority.OTT_AUTHORITY)
                .issuedAt(instantSms).build());

        Authentication auth = UsernamePasswordAuthenticationToken.authenticated(m, null, autorites);
        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(auth);
        contextRepository.saveContext(context, req, res);

        if (session != null) {
            session.removeAttribute(ATTR_MDP_OK);                // le prochain acces repasse par le mot de passe
            session.removeAttribute(ATTR_MDP_INSTANT);
        }

        SavedRequest saved = requestCache.getRequest(req, res);
        return saved == null ? null : saved.getRedirectUrl();
    }
}