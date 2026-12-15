package ci.dgtcp.hc.config;

import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;

@Slf4j
@Configuration
@EnableConfigurationProperties(HcProperties.class)
@RequiredArgsConstructor
public class HcPropertiesConfig {

    private final HcProperties props;
    private final Environment environment;

    @PostConstruct
    void verifier() {
        // Controle : montre les valeurs hc.* reellement lues (aucun secret, aucun mot de passe)
        log.info("[HC] code autorisation={} | idToken={} | accessToken={} | refreshToken={} | totp={} | session={}",
                props.jetons().dureeCodeAutorisation(),
                props.jetons().dureeIdToken(),
                props.jetons().dureeAccessToken(),
                props.jetons().dureeRefreshToken(),
                props.totp().enabled(),
                props.session().inactiviteMax());

        // RG-16 : le code SMS de developpement est interdit hors profil dev.
        boolean dev = environment.acceptsProfiles(Profiles.of("dev"));
        if (props.sms().codeDevActive() && !dev) {
            throw new IllegalStateException(
                    "hc.sms.code-dev-active=true est interdit hors profil dev (RG-16).");
        }
    }
}