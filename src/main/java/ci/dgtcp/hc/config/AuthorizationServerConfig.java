package ci.dgtcp.hc.config;

import ci.dgtcp.hc.service.HabilitationTokenService;
import com.nimbusds.jose.jwk.JWKSet;
import com.nimbusds.jose.jwk.RSAKey;
import com.nimbusds.jose.jwk.source.ImmutableJWKSet;
import com.nimbusds.jose.jwk.source.JWKSource;
import com.nimbusds.jose.proc.SecurityContext;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.annotation.Order;
import org.springframework.http.MediaType;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.OAuth2AuthorizationServerConfiguration;
import org.springframework.security.config.annotation.web.configurers.oauth2.server.authorization.OAuth2AuthorizationServerConfigurer;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.oauth2.core.oidc.endpoint.OidcParameterNames;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.server.authorization.OAuth2TokenType;
import org.springframework.security.oauth2.server.authorization.settings.AuthorizationServerSettings;
import org.springframework.security.oauth2.server.authorization.token.JwtEncodingContext;
import org.springframework.security.oauth2.server.authorization.token.OAuth2TokenCustomizer;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.LoginUrlAuthenticationEntryPoint;
import org.springframework.security.web.util.matcher.MediaTypeRequestMatcher;

import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.interfaces.RSAPrivateKey;
import java.security.interfaces.RSAPublicKey;
import java.time.Instant;
import java.util.UUID;

import ci.dgtcp.hc.entity.Agent;
import ci.dgtcp.hc.repository.AgentRepository;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.OAuth2ErrorCodes;

import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;

@EnableMethodSecurity
@Configuration
@RequiredArgsConstructor
public class AuthorizationServerConfig {

    private final HcProperties props;
    private final AgentRepository agentRepository;
    private final HabilitationTokenService habilitationTokenService;

    @Value("${hc.issuer:http://localhost:9000}")
    private String issuer;

    @Value("${hc.login-url:http://localhost:9000/swagger-ui/index.html}")
    private String loginUrl;

    /** Chaine de securite des endpoints OIDC : /oauth2/authorize, /oauth2/token, /oauth2/jwks, etc. */
    @Bean
    @Order(1)
    public SecurityFilterChain authorizationServerSecurityFilterChain(HttpSecurity http) throws Exception {
        OAuth2AuthorizationServerConfigurer authorizationServerConfigurer =
                new OAuth2AuthorizationServerConfigurer();

        http
                .securityMatcher(authorizationServerConfigurer.getEndpointsMatcher())
                .with(authorizationServerConfigurer, configurer -> configurer.oidc(Customizer.withDefaults()))
                .authorizeHttpRequests(auth -> auth.anyRequest().authenticated())
                .csrf(csrf -> csrf.ignoringRequestMatchers(authorizationServerConfigurer.getEndpointsMatcher()))
                .exceptionHandling(ex -> ex.defaultAuthenticationEntryPointFor(
                        new LoginUrlAuthenticationEntryPoint(loginUrl),
                        new MediaTypeRequestMatcher(MediaType.TEXT_HTML)))
                .oauth2ResourceServer(rs -> rs.jwt(Customizer.withDefaults()));

        return http.build();
    }

    /**
     * La connexion passe uniquement par /api/auth (mot de passe puis code SMS).
     * Ce bean refuse toute authentification par defaut et evite le mot de passe aleatoire genere par Spring Boot.
     */
    @Bean
    public UserDetailsService userDetailsService() {
        return username -> {
            throw new UsernameNotFoundException("Connexion uniquement via /api/auth");
        };
    }

    /** Cle RSA de signature (RS256), generee au demarrage : les jetons deviennent invalides au redemarrage. */
    @Bean
    public JWKSource<SecurityContext> jwkSource() {
        KeyPair keyPair = genererCleRsa();
        RSAKey rsaKey = new RSAKey.Builder((RSAPublicKey) keyPair.getPublic())
                .privateKey((RSAPrivateKey) keyPair.getPrivate())
                .keyID(UUID.randomUUID().toString())
                .build();
        return new ImmutableJWKSet<>(new JWKSet(rsaKey));
    }

    @Bean
    public JwtDecoder jwtDecoder(JWKSource<SecurityContext> jwkSource) {
        return OAuth2AuthorizationServerConfiguration.jwtDecoder(jwkSource);
    }

    @Bean
    public AuthorizationServerSettings authorizationServerSettings() {
        return AuthorizationServerSettings.builder().issuer(issuer).build();
    }

    private static KeyPair genererCleRsa() {
        try {
            KeyPairGenerator generator = KeyPairGenerator.getInstance("RSA");
            generator.initialize(2048);
            return generator.generateKeyPair();
        } catch (Exception ex) {
            throw new IllegalStateException("Impossible de generer la cle RSA", ex);
        }
    }

    /**
     * RG-02 : l'id_token expire apres hc.jetons.duree-id-token (15 min), pas les 30 min par defaut.
     * RG-15 / EF-16 : structures[] dans l'id_token et l'access_token, seulement avec la portee "habilitations".
     */
    @Bean
    public OAuth2TokenCustomizer<JwtEncodingContext> personnalisationJetons() {
        return context -> {
            String type = context.getTokenType().getValue();
            boolean idToken = OidcParameterNames.ID_TOKEN.equals(type);
            boolean accessToken = OAuth2TokenType.ACCESS_TOKEN.getValue().equals(type);

            // RG-14 : un compte suspendu ou inactif n'obtient plus de jeton, y compris au renouvellement
            if (accessToken) {
                String matricule = context.getPrincipal().getName();
                String statut = agentRepository.findById(matricule).map(Agent::getStatut).orElse(null);
                if (statut == null
                        || "SUSPENDU".equalsIgnoreCase(statut)
                        || "INACTIF".equalsIgnoreCase(statut)) {
                    throw new OAuth2AuthenticationException(
                            new OAuth2Error(OAuth2ErrorCodes.INVALID_GRANT, "Compte indisponible.", null));
                }
            }

            if (idToken) {
                context.getClaims().expiresAt(Instant.now().plus(props.jetons().dureeIdToken()));
            }

            if ((idToken || accessToken) && context.getAuthorizedScopes().contains("habilitations")) {
                String matricule = context.getPrincipal().getName();
                String clientId = context.getRegisteredClient().getClientId();
                context.getClaims().claim("structures",
                        habilitationTokenService.structuresPour(matricule, clientId));
            }
        };
    }
}