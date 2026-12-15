package ci.dgtcp.hc.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

import java.time.Duration;

@ConfigurationProperties(prefix = "hc")
public record HcProperties(
        @DefaultValue Jetons jetons,
        @DefaultValue Sms sms,
        @DefaultValue MotDePasse motDePasse,
        @DefaultValue Session session,
        @DefaultValue Client client,
        @DefaultValue Totp totp) {

    public record Jetons(
            @DefaultValue("15m") Duration dureeCodeAutorisation,
            @DefaultValue("15m") Duration dureeIdToken,
            @DefaultValue("15m") Duration dureeAccessToken,
            @DefaultValue("8h") Duration dureeRefreshToken) {}

    public record Sms(
            @DefaultValue("6") int longueurCode,
            @DefaultValue("5m") Duration validite,
            @DefaultValue("3") int essaisMax,
            @DefaultValue("false") boolean codeDevActive) {}

    public record MotDePasse(
            @DefaultValue("12") int longueurProvisoire,
            @DefaultValue("72h") Duration validiteProvisoire,
            @DefaultValue("10") int longueurMinDefinitif,
            @DefaultValue("5") int erreursAvantVerrouillage,
            @DefaultValue("15m") Duration dureeVerrouillage) {}

    public record Session(
            @DefaultValue("30m") Duration inactiviteMax) {}

    public record Client(
            @DefaultValue("32") int longueurSecretOctets) {}

    public record Totp(
            @DefaultValue("true") boolean enabled) {}
}