package ci.dgtcp.hc.dto;

import io.swagger.v3.oas.annotations.media.Schema;

public class Choose2faRequest {

    @Schema(description = "Matricule de l'agent", example = "123456A")
    private String matricule;

    @Schema(description = "Methode 2FA souhaitee : SMS ou QR_CODE", example = "SMS")
    private String methode;

    public Choose2faRequest() {
    }

    public String getMatricule() {
        return matricule;
    }

    public void setMatricule(String matricule) {
        this.matricule = matricule;
    }

    public String getMethode() {
        return methode;
    }

    public void setMethode(String methode) {
        this.methode = methode;
    }
}