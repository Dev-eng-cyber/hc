package ci.dgtcp.hc.dto;

public record ApplicationSecretDto(
        ApplicationDto application,
        String clientSecret,
        String avertissement) {

    public static ApplicationSecretDto de(ApplicationDto app, String secret) {
        return new ApplicationSecretDto(app, secret,
                "Copiez ce secret maintenant : il ne sera plus jamais affiché.");
    }
}