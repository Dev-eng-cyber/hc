package ci.dgtcp.hc.service;

import ci.dgtcp.hc.config.HcProperties;
import lombok.RequiredArgsConstructor;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.stereotype.Component;

import java.security.SecureRandom;

@Component
@RequiredArgsConstructor
public class SmsCodeGenerator {

    private final HcProperties props;
    private final Environment environment;
    private final SecureRandom random = new SecureRandom();

    public String generer(String telephone) {
        int longueur = props.sms().longueurCode();

        // RG-16 : en développement, les 6 derniers chiffres du téléphone
        if (props.sms().codeDevActive() && environment.acceptsProfiles(Profiles.of("dev"))) {
            String chiffres = telephone == null ? "" : telephone.replaceAll("\\D", "");
            if (chiffres.length() >= longueur) {
                return chiffres.substring(chiffres.length() - longueur);
            }
        }

        // RG-04 : 6 chiffres aléatoires (SecureRandom)
        StringBuilder sb = new StringBuilder(longueur);
        for (int i = 0; i < longueur; i++) {
            sb.append(random.nextInt(10));
        }
        return sb.toString();
    }
}