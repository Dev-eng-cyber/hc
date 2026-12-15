package ci.dgtcp.hc.service;

import ci.dgtcp.hc.config.HcProperties;
import ci.dgtcp.hc.entity.Agent;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.oauth2.jose.jws.SignatureAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class ConsoleTokenService {

    public static final String AUDIENCE = "hc-console";

    private final JwtEncoder jwtEncoder;
    private final HcProperties props;

    @Value("${hc.issuer:http://localhost:9000}")
    private String issuer;

    public record Jeton(String valeur, long expiresIn) {}

    public Jeton emettre(Agent agent) {
        Instant maintenant = Instant.now();
        Duration duree = props.jetons().dureeAccessToken();

        List<String> roles = new ArrayList<>();
        roles.add("AGENT");
        if ("ADMIN_HC".equals(agent.getProfil())) {
            roles.add("ADMIN_HC");
        }

        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer(issuer)
                .subject(agent.getMatricule())
                .audience(List.of(AUDIENCE))
                .issuedAt(maintenant)
                .expiresAt(maintenant.plus(duree))
                .id(UUID.randomUUID().toString())
                .claim("roles", roles)
                .build();

        String valeur = jwtEncoder.encode(JwtEncoderParameters.from(
                JwsHeader.with(SignatureAlgorithm.RS256).build(), claims)).getTokenValue();
        return new Jeton(valeur, duree.toSeconds());
    }
}