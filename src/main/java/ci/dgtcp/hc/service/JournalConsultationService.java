package ci.dgtcp.hc.service;

import ci.dgtcp.hc.dto.JournalDto;
import ci.dgtcp.hc.dto.PageJournalDto;
import ci.dgtcp.hc.entity.Journal;
import ci.dgtcp.hc.repository.JournalConsultationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class JournalConsultationService {

    private static final int TAILLE_MAX = 100;

    private final JournalConsultationRepository repository;

    @Transactional(readOnly = true)
    public PageJournalDto rechercher(String matricule, String auteur, String action,
                                     LocalDate du, LocalDate au, int page, int taille) {
        if (du != null && au != null && du.isAfter(au)) {
            throw new IllegalArgumentException("La date de début doit être antérieure ou égale à la date de fin.");
        }
        LocalDateTime debut = du != null ? du.atStartOfDay() : LocalDateTime.of(1970, 1, 1, 0, 0);
        LocalDateTime fin = au != null ? au.plusDays(1).atStartOfDay() : LocalDateTime.of(2999, 12, 31, 0, 0);

        int p = Math.max(page, 0);
        int t = Math.min(Math.max(taille, 1), TAILLE_MAX);

        Page<Journal> resultat = repository.rechercher(
                majuscules(matricule), majuscules(auteur), majuscules(action),
                debut, fin, PageRequest.of(p, t));

        return new PageJournalDto(
                resultat.getContent().stream().map(JournalDto::de).toList(),
                resultat.getNumber(), resultat.getSize(),
                resultat.getTotalElements(), resultat.getTotalPages());
    }

    @Transactional(readOnly = true)
    public List<String> actions() {
        return repository.actionsDistinctes();
    }

    private static String majuscules(String s) {
        return (s == null || s.isBlank()) ? null : s.trim().toUpperCase();
    }
}