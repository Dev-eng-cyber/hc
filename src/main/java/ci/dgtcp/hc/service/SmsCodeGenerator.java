package ci.dgtcp.hc.service;

import ci.dgtcp.hc.config.HcProperties;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.security.SecureRandom;

@Component
@RequiredArgsConstructor
public class SmsCodeGenerator {

    private final HcProperties props;
    private final SecureRandom random = new SecureRandom();

    public String generer(String telephone) {
        int longueur = props.sms().longueurCode();

        // RG-04 : 6 chiffres aléatoires (SecureRandom)
        StringBuilder sb = new StringBuilder(longueur);
        for (int i = 0; i < longueur; i++) {
            sb.append(random.nextInt(10));
        }
        return sb.toString();
    }
}