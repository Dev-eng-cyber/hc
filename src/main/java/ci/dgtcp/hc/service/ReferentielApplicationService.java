package ci.dgtcp.hc.service;

import ci.dgtcp.hc.dto.*;
import ci.dgtcp.hc.entity.*;
import ci.dgtcp.hc.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class ReferentielApplicationService {

    private final ApplicationClienteRepository applicationRepository;
    private final FonctionnaliteRepository fonctionnaliteRepository;
    private final GroupeApplicationRepository groupeRepository;
    private final HabilitationRepository habilitationRepository;
    private final JournalService journalService;

    // ----- Fonctionnalités -----

    @Transactional(readOnly = true)
    public List<FonctionnaliteDto> fonctionnalites(Long appId) {
        trouverApplication(appId);
        return fonctionnaliteRepository.findByApplicationIdOrderByCode(appId)
                .stream().map(FonctionnaliteDto::de).toList();
    }

    @Transactional
    public FonctionnaliteDto creerFonctionnalite(Long appId, CreationFonctionnaliteRequest req,
                                                 String admin, String ip) {
        ApplicationCliente app = trouverApplication(appId);
        String code = normaliser(req == null ? null : req.code(), "Code de fonctionnalité");
        if (fonctionnaliteRepository.findByApplicationIdAndCode(appId, code).isPresent()) {
            throw new IllegalArgumentException("La fonctionnalité " + code + " existe déjà pour " + app.getCode() + ".");
        }
        Fonctionnalite f = new Fonctionnalite();
        f.setApplication(app);
        f.setCode(code);
        f.setLibelle(vide(req.libelle()) ? null : req.libelle().trim());
        f = fonctionnaliteRepository.saveAndFlush(f);
        journalService.enregistrer("FONCTIONNALITE_CREEE", admin, admin, ip, app.getCode() + " / " + code);
        return FonctionnaliteDto.de(f);
    }

    @Transactional
    public void supprimerFonctionnalite(Long appId, Long id, String admin, String ip) {
        ApplicationCliente app = trouverApplication(appId);
        Fonctionnalite f = fonctionnaliteRepository.findById(id)
                .filter(x -> x.getApplication().getId().equals(appId))
                .orElseThrow(() -> new IllegalArgumentException("Fonctionnalité inconnue : " + id));
        for (GroupeApplication g : groupeRepository.findByFonctionnalitesId(id)) {
            g.getFonctionnalites().remove(f);
            groupeRepository.save(g);
        }
        fonctionnaliteRepository.delete(f);
        fonctionnaliteRepository.flush();
        journalService.enregistrer("FONCTIONNALITE_SUPPRIMEE", admin, admin, ip,
                app.getCode() + " / " + f.getCode());
    }

    // ----- Groupes -----

    @Transactional(readOnly = true)
    public List<GroupeDto> groupes(Long appId) {
        trouverApplication(appId);
        return groupeRepository.findByApplicationIdOrderByCode(appId)
                .stream().map(GroupeDto::de).toList();
    }

    @Transactional
    public GroupeDto creerGroupe(Long appId, CreationGroupeRequest req, String admin, String ip) {
        ApplicationCliente app = trouverApplication(appId);
        String code = normaliser(req == null ? null : req.code(), "Code de groupe");
        if (groupeRepository.findByApplicationIdAndCode(appId, code).isPresent()) {
            throw new IllegalArgumentException("Le groupe " + code + " existe déjà pour " + app.getCode() + ".");
        }
        GroupeApplication g = new GroupeApplication();
        g.setApplication(app);
        g.setCode(code);
        g.setLibelle(vide(req.libelle()) ? null : req.libelle().trim());
        g.getFonctionnalites().addAll(resoudre(appId, req.fonctionnalites()));
        g = groupeRepository.saveAndFlush(g);
        journalService.enregistrer("GROUPE_CREE", admin, admin, ip,
                app.getCode() + " / " + code + " / " + codes(g));
        return GroupeDto.de(g);
    }

    @Transactional
    public GroupeDto modifierGroupe(Long appId, Long id, CreationGroupeRequest req, String admin, String ip) {
        ApplicationCliente app = trouverApplication(appId);
        GroupeApplication g = trouverGroupe(appId, id);
        if (req != null && req.libelle() != null) {
            g.setLibelle(req.libelle().isBlank() ? null : req.libelle().trim());
        }
        g.getFonctionnalites().clear();
        g.getFonctionnalites().addAll(resoudre(appId, req == null ? null : req.fonctionnalites()));
        g = groupeRepository.saveAndFlush(g);
        journalService.enregistrer("GROUPE_MODIFIE", admin, admin, ip,
                app.getCode() + " / " + g.getCode() + " / " + codes(g));
        return GroupeDto.de(g);
    }

    @Transactional
    public void supprimerGroupe(Long appId, Long id, String admin, String ip) {
        ApplicationCliente app = trouverApplication(appId);
        GroupeApplication g = trouverGroupe(appId, id);
        if (habilitationRepository.existsByApplicationIdAndGroupe(appId, g.getCode())) {
            throw new IllegalArgumentException("Le groupe " + g.getCode()
                    + " est attribué à des agents : retirez d'abord ces habilitations.");
        }
        groupeRepository.delete(g);
        groupeRepository.flush();
        journalService.enregistrer("GROUPE_SUPPRIME", admin, admin, ip, app.getCode() + " / " + g.getCode());
    }

    // ----- utilitaires -----

    private Set<Fonctionnalite> resoudre(Long appId, List<String> codes) {
        Set<Fonctionnalite> resultat = new LinkedHashSet<>();
        if (codes == null) return resultat;
        for (String brut : codes) {
            if (vide(brut)) continue;
            String code = brut.trim().toUpperCase();
            resultat.add(fonctionnaliteRepository.findByApplicationIdAndCode(appId, code)
                    .orElseThrow(() -> new IllegalArgumentException(
                            "Fonctionnalité non déclarée pour cette application : " + code)));
        }
        return resultat;
    }

    private String codes(GroupeApplication g) {
        return g.getFonctionnalites().stream().map(Fonctionnalite::getCode).sorted().toList().toString();
    }

    private ApplicationCliente trouverApplication(Long id) {
        return applicationRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Application inconnue : " + id));
    }

    private GroupeApplication trouverGroupe(Long appId, Long id) {
        return groupeRepository.findById(id)
                .filter(x -> x.getApplication().getId().equals(appId))
                .orElseThrow(() -> new IllegalArgumentException("Groupe inconnu : " + id));
    }

    private static String normaliser(String brut, String nom) {
        if (vide(brut)) throw new IllegalArgumentException(nom + " obligatoire.");
        String code = brut.trim().toUpperCase();
        if (!code.matches("[A-Z0-9_]{2,50}")) {
            throw new IllegalArgumentException(nom + " invalide : 2 à 50 caractères, lettres, chiffres ou souligné.");
        }
        return code;
    }

    private static boolean vide(String s) {
        return s == null || s.isBlank();
    }
}