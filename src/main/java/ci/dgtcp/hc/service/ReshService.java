package ci.dgtcp.hc.service;

import ci.dgtcp.hc.entity.ReshAgent;
import ci.dgtcp.hc.repository.ReshAgentRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

/** Seul point d'accès à RESH : remplacé plus tard par le vrai référentiel. */
@Service
@RequiredArgsConstructor
public class ReshService {

    private final ReshAgentRepository repository;

    public Optional<ReshAgent> rechercher(String matricule) {
        return repository.findById(matricule.trim().toUpperCase());
    }

    /** L'agent RESH dont le matricule ET le numéro de téléphone correspondent. */
    public Optional<ReshAgent> rechercher(String matricule, String telephone) {
        return rechercher(matricule).filter(r -> memeNumero(r.getTelephone(), telephone));
    }

    public List<ReshAgent> listerActifs() {
        return repository.findByActifTrueOrderByMatricule();
    }

    /** Compare deux numéros sans tenir compte des espaces, du + ni de l'indicatif 225. */
    static boolean memeNumero(String a, String b) {
        return !normaliser(a).isEmpty() && normaliser(a).equals(normaliser(b));
    }

    private static String normaliser(String numero) {
        if (numero == null) return "";
        String chiffres = numero.replaceAll("\\D", "");
        if (chiffres.startsWith("00225")) chiffres = chiffres.substring(5);
        else if (chiffres.startsWith("225") && chiffres.length() > 10) chiffres = chiffres.substring(3);
        return chiffres;
    }
}