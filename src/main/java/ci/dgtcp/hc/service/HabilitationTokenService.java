package ci.dgtcp.hc.service;

import ci.dgtcp.hc.entity.Fonctionnalite;
import ci.dgtcp.hc.entity.GroupeApplication;
import ci.dgtcp.hc.entity.Habilitation;
import ci.dgtcp.hc.repository.GroupeApplicationRepository;
import ci.dgtcp.hc.repository.HabilitationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

@Service
@RequiredArgsConstructor
public class HabilitationTokenService {

    private final HabilitationRepository habilitationRepository;
    private final GroupeApplicationRepository groupeRepository;

    @Transactional(readOnly = true)
    public List<Map<String, Object>> structuresPour(String matricule, String clientId) {
        // code de groupe -> codes de fonctionnalités, pour cette application
        Map<String, Set<String>> fonctionsParGroupe = new HashMap<>();
        for (GroupeApplication g : groupeRepository.findByApplicationClientId(clientId)) {
            Set<String> codes = new TreeSet<>();
            for (Fonctionnalite f : g.getFonctionnalites()) {
                codes.add(f.getCode());
            }
            fonctionsParGroupe.put(g.getCode(), codes);
        }

        Map<String, Set<String>> groupesParStructure = new TreeMap<>();
        for (Habilitation h : habilitationRepository.findByAgentMatriculeAndApplicationClientId(matricule, clientId)) {
            if (h.getStructure() == null || h.getGroupe() == null) continue;
            groupesParStructure.computeIfAbsent(h.getStructure(), s -> new TreeSet<>()).add(h.getGroupe());
        }

        List<Map<String, Object>> structures = new ArrayList<>();
        groupesParStructure.forEach((structure, groupes) -> {
            Set<String> fonctionnalites = new TreeSet<>();
            for (String groupe : groupes) {
                fonctionnalites.addAll(fonctionsParGroupe.getOrDefault(groupe, Set.of()));
            }
            Map<String, Object> entree = new LinkedHashMap<>();
            entree.put("structure", structure);
            entree.put("groupes", new ArrayList<>(groupes));
            entree.put("fonctionnalites", new ArrayList<>(fonctionnalites));
            structures.add(entree);
        });
        return structures;
    }
}