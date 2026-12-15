package ci.dgtcp.hc.service;

import ci.dgtcp.hc.entity.Journal;
import ci.dgtcp.hc.repository.JournalRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
public class JournalService {

    private final JournalRepository journalRepository;

    public void enregistrer(
            String action,
            String matriculeAgent,
            String auteurMatricule,
            String adresseIp,
            String details) {
        Journal logEntry = Journal.builder()
                .dateHeure(LocalDateTime.now())
                .action(action)
                .matriculeAgent(matriculeAgent)
                .auteurMatricule(auteurMatricule)
                .adresseIp(adresseIp)
                .details(details)
                .build();

        journalRepository.save(logEntry);
    }
}