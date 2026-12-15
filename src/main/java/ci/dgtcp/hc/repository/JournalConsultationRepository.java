package ci.dgtcp.hc.repository;

import ci.dgtcp.hc.entity.Journal;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

/** Lecture seule du journal, avec filtres facultatifs. */
public interface JournalConsultationRepository extends JpaRepository<Journal, Long> {

    @Query("""
            select j from Journal j
            where (:matricule is null or j.matriculeAgent = :matricule)
              and (:auteur is null or j.auteurMatricule = :auteur)
              and (:action is null or j.action = :action)
              and j.dateHeure >= :debut
              and j.dateHeure < :fin
            order by j.dateHeure desc, j.id desc
            """)
    Page<Journal> rechercher(@Param("matricule") String matricule,
                             @Param("auteur") String auteur,
                             @Param("action") String action,
                             @Param("debut") LocalDateTime debut,
                             @Param("fin") LocalDateTime fin,
                             Pageable pageable);

    @Query("select distinct j.action from Journal j order by j.action")
    List<String> actionsDistinctes();
}