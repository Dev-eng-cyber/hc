package ci.dgtcp.hc.dto;

import io.swagger.v3.oas.annotations.media.Schema;

public class Verify2faRequest {

    @Schema(description = "Matricule de l'agent", example = "123456A")
    private String matricule;

    @Schema(description = "Code OTP SMS ou code TOTP Google Authenticator a 6 chiffres", example = "482910")
    private String code;

    public Verify2faRequest() {
    }

    public String getMatricule() {
        return matricule;
    }

    public void setMatricule(String matricule) {
        this.matricule = matricule;
    }

    public String getCode() {
        return code;
    }

    public void setCode(String code) {
        this.code = code;
    }
}