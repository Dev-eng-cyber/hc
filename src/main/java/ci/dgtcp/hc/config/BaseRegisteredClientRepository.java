package ci.dgtcp.hc.config;

import ci.dgtcp.hc.config.HcProperties;
import ci.dgtcp.hc.entity.ApplicationCliente;
import ci.dgtcp.hc.repository.ApplicationClienteRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.oauth2.core.AuthorizationGrantType;
import org.springframework.security.oauth2.core.ClientAuthenticationMethod;
import org.springframework.security.oauth2.jose.jws.SignatureAlgorithm;
import org.springframework.security.oauth2.server.authorization.client.RegisteredClient;
import org.springframework.security.oauth2.server.authorization.client.RegisteredClientRepository;
import org.springframework.security.oauth2.server.authorization.settings.ClientSettings;
import org.springframework.security.oauth2.server.authorization.settings.TokenSettings;
import org.springframework.stereotype.Component;

/**
 * Charge les applications clientes depuis la base (étape 3.4).
 * Une application SUSPENDUE est invisible : le serveur répond invalid_client.
 * Lecture seule : l'enregistrement passe par l'administration (étape 4).
 */
@Component
@RequiredArgsConstructor
public class BaseRegisteredClientRepository implements RegisteredClientRepository {

    private final ApplicationClienteRepository repository;
    private final HcProperties props;

    @Override
    public void save(RegisteredClient registeredClient) {
        throw new UnsupportedOperationException(
                "Les applications clientes sont gérées par l'administration HC");
    }

    @Override
    public RegisteredClient findById(String id) {
        try {
            return repository.findById(Long.valueOf(id))
                    .filter(ApplicationCliente::estActive)
                    .map(this::convertir)
                    .orElse(null);
        } catch (NumberFormatException e) {
            return null;
        }
    }

    @Override
    public RegisteredClient findByClientId(String clientId) {
        return repository.findByClientId(clientId)
                .filter(ApplicationCliente::estActive)
                .map(this::convertir)
                .orElse(null);
    }

    private RegisteredClient convertir(ApplicationCliente app) {
        RegisteredClient.Builder b = RegisteredClient.withId(String.valueOf(app.getId()))
                .clientId(app.getClientId())
                .clientName(app.getNom())
                .clientSecret(app.getClientSecretHash())   // BCrypt sans préfixe {bcrypt}
                .clientAuthenticationMethod(ClientAuthenticationMethod.CLIENT_SECRET_BASIC)   // RG-13
                .authorizationGrantType(AuthorizationGrantType.AUTHORIZATION_CODE)
                .authorizationGrantType(AuthorizationGrantType.REFRESH_TOKEN)
                .clientSettings(ClientSettings.builder()
                        .requireProofKey(true)                    // PKCE obligatoire (RG-13)
                        .requireAuthorizationConsent(false)
                        .build())
                .tokenSettings(TokenSettings.builder()
                        .authorizationCodeTimeToLive(props.jetons().dureeCodeAutorisation())  // RG-01
                        .accessTokenTimeToLive(props.jetons().dureeAccessToken())             // RG-02
                        .refreshTokenTimeToLive(props.jetons().dureeRefreshToken())           // RG-03
                        .reuseRefreshTokens(false)                // rotation
                        .idTokenSignatureAlgorithm(SignatureAlgorithm.RS256)
                        .build());

        app.getRedirectUris().forEach(b::redirectUri);   // comparées exactement, sans joker
        app.getScopes().forEach(b::scope);
        return b.build();
    }
}