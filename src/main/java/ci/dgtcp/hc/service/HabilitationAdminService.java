package ci.dgtcp.hc.service;

import ci.dgtcp.hc.dto.AttributionHabilitationRequest;
import ci.dgtcp.hc.dto.HabilitationDto;
import ci.dgtcp.hc.entity.Agent;
import ci.dgtcp.hc.entity.ApplicationCliente;
import ci.dgtcp.hc.entity.Habilitation;
import ci.dgtcp.hc.repository.AgentRepository;
import ci.dgtcp.hc.repository.ApplicationClienteRepository;
import ci.dgtcp.hc.repository.HabilitationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class HabilitationAdminService {

    private final HabilitationRepository habilitationRepository;
    private final AgentRepository agentRepository;
    private final ApplicationClienteRepository applicationRepository;
    private final JournalService journalService;

    /** EF-14 : attribuer un ou plusieurs groupes d'une application, pour une structure. */
    @Transactional
    public List<HabilitationDto> attribuer(AttributionHabilitationRequest req, String admin, String ip) {
        if (req == null || vide(req.matricule()) || vide(req.applicationCode())
                || vide(req.structure()) || req.groupes() == null || req.groupes().isEmpty()) {
            throw new IllegalArgumentException("Matricule, application, structure et au moins un groupe sont obligatoires.");
        }
        String matricule = req.matricule().trim().toUpperCase();
        Agent agent = agentRepository.findById(matricule)
                .orElseThrow(() -> new IllegalArgumentException("Agent inconnu : " + matricule));
        ApplicationCliente application = applicationRepository.findByCode(req.applicationCode().trim())
                .orElseThrow(() -> new IllegalArgumentException("Application inconnue : " + req.applicationCode()));

        String structure = req.structure().trim().toUpperCase();
        List<HabilitationDto> crees = new ArrayList<>();

        for (String brut : req.groupes()) {
            if (vide(brut)) continue;
            String groupe = brut.trim().toUpperCase();
            if (habilitationRepository.existsByAgentMatriculeAndApplicationIdAndStructureAndGroupe(
                    matricule, application.getId(), structure, groupe)) {
                continue; // deja attribue
            }
            Habilitation h = Habilitation.builder()
                    .agent(agent)
                    .application(application)
                    .structure(structure)
                    .groupe(groupe)
                    .dateAttribution(LocalDate.now())
                    .attribuePar(admin)
                    .build();
            crees.add(HabilitationDto.de(habilitationRepository.save(h)));
            journalService.enregistrer("HABILITATION_ATTRIBUEE", matricule, admin, ip,
                    application.getCode() + " / " + structure + " / " + groupe);
        }
        return crees;
    }

    /** EF-15 : retirer un groupe ; visible au prochain jeton (15 min au plus). */
    @Transactional
    public void retirer(Long id, String admin, String ip) {
        Habilitation h = habilitationRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Habilitation inconnue : " + id));
        String detail = h.getApplication().getCode() + " / " + h.getStructure() + " / " + h.getGroupe();
        String matricule = h.getAgent().getMatricule();
        habilitationRepository.delete(h);
        journalService.enregistrer("HABILITATION_RETIREE", matricule, admin, ip, detail);
    }

    @Transactional(readOnly = true)
    public List<HabilitationDto> lister(String matricule) {
        return habilitationRepository.findByAgentMatricule(matricule.trim().toUpperCase())
                .stream().map(HabilitationDto::de).toList();
    }

    private static boolean vide(String s) {
        return s == null || s.isBlank();
    }
}