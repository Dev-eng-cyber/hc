package ci.dgtcp.hc.dto;

import lombok.Getter;
import lombok.Setter;

import java.util.List;

@Setter
@Getter
public class AuthResponse {

    private boolean succes;
    private boolean totpDisponible;
    private List<String> methodesDisponibles;
    private String profil;     // "ADMIN_HC" ou null
    private boolean admin;     // vrai si profil == ADMIN_HC
    private String message;
    private String accessToken;
    private Long expiresIn;
    private String matricule;
    private String destination;   // "CONSOLE_ADMIN" ou "APPLICATION"
    private String prochaineEtape;
    private String telephoneMasque;
    private String otpAuthUri;
    private Boolean totpActif;   // null = non renseigne (autres endpoints)
    private boolean smsActif;
    private String redirectUrl;   // adresse /oauth2/authorize à rouvrir après les deux facteurs

    public String getRedirectUrl() { return redirectUrl; }
    public void setRedirectUrl(String redirectUrl) { this.redirectUrl = redirectUrl; }
    public boolean isSmsActif() { return smsActif; }

    public AuthResponse() {
    }

    public AuthResponse(boolean succes, String message, String matricule, String prochaineEtape) {
        this.succes = succes;
        this.message = message;
        this.matricule = matricule;
        this.prochaineEtape = prochaineEtape;
    }

    public void setSmsActif(boolean smsActive) {
        this.smsActif = smsActive;
    }
}