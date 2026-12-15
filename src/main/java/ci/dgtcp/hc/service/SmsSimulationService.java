package ci.dgtcp.hc.service;

import org.springframework.stereotype.Service;

@Service
public class SmsSimulationService {

    public void envoyerSmsSimule(String matricule, String telephone, String otp) {
        String numeroMasque = masquerNumero(telephone);
        System.out.println("[SMS SIMULATION] Matricule " + matricule
                + " -> " + numeroMasque + " | Code OTP = " + otp);
    }

    public String masquerNumero(String telephone) {
        return masquerTelephone(telephone);
    }

    public String envoyerOtpSimule(String telephone, String otp) {
        String telephoneMasque = masquerTelephone(telephone);
        System.out.println("[SMS SIMULATION] Envoi vers " + telephoneMasque + " : code OTP = " + otp);
        return telephoneMasque;
    }

    public String masquerTelephone(String telephone) {
        if (telephone == null || telephone.isBlank()) {
            return "Numero indisponible";
        }
        String digits = telephone.replaceAll("\\s+", "");
        if (digits.length() <= 4) {
            return "****";
        }
        String debut = digits.substring(0, 2);
        String fin = digits.substring(digits.length() - 2);
        return debut + " ** ** ** " + fin;
    }
}