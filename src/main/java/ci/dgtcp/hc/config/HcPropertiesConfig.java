package ci.dgtcp.hc.config;

import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Configuration;

@Slf4j
@Configuration
@EnableConfigurationProperties(HcProperties.class)
@RequiredArgsConstructor
public class HcPropertiesConfig {

    private final HcProperties props;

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
    }
}