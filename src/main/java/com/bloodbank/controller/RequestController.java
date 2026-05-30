package com.bloodbank.controller;

import com.bloodbank.model.BloodRequest;
import com.bloodbank.model.BloodStock;
import com.bloodbank.model.User;
import com.bloodbank.repository.BloodRequestRepository;
import com.bloodbank.repository.BloodStockRepository;
import jakarta.servlet.http.HttpSession;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Optional;
import java.util.Map;

@RestController
@RequestMapping("/api/requests")
public class RequestController {

    @Autowired
    private BloodRequestRepository requestRepository;
    
    @Autowired
    private BloodStockRepository stockRepository;

    @GetMapping
    public ResponseEntity<?> getAllRequests(HttpSession session) {
        User user = (User) session.getAttribute("user");
        if (user == null) {
            return ResponseEntity.status(401).body(Map.of("message", "Not logged in"));
        }
        return ResponseEntity.ok(requestRepository.findAll());
    }

    @PostMapping("/create")
    public ResponseEntity<?> createRequest(@RequestBody BloodRequest request, HttpSession session) {
        User user = (User) session.getAttribute("user");
        if (user == null) {
            return ResponseEntity.status(401).body(Map.of("message", "Not logged in"));
        }
        
        request.setRequestedBy(user);
        request.setStatus("PENDING");
        requestRepository.save(request);
        return ResponseEntity.ok(Map.of("message", "Request submitted successfully"));
    }

    @PostMapping("/{id}/approve")
    public ResponseEntity<?> approveRequest(@PathVariable Long id, HttpSession session) {
        User user = (User) session.getAttribute("user");
        if (user == null || !"ADMIN".equals(user.getRole())) {
            return ResponseEntity.status(403).body(Map.of("message", "Only admins can approve requests"));
        }

        Optional<BloodRequest> optionalReq = requestRepository.findById(id);
        if (optionalReq.isPresent()) {
            BloodRequest request = optionalReq.get();
            if ("APPROVED".equals(request.getStatus())) {
                return ResponseEntity.badRequest().body(Map.of("message", "Already approved"));
            }

            Optional<BloodStock> stockOpt = stockRepository.findByBloodGroup(request.getBloodGroup());
            if (stockOpt.isPresent()) {
                BloodStock stock = stockOpt.get();
                if (stock.getUnits() >= request.getUnits()) {
                    stock.setUnits(stock.getUnits() - request.getUnits());
                    stockRepository.save(stock);
                    
                    request.setStatus("APPROVED");
                    requestRepository.save(request);
                    return ResponseEntity.ok(Map.of("message", "Request approved"));
                } else {
                    return ResponseEntity.badRequest().body(Map.of("message", "Insufficient stock"));
                }
            } else {
                return ResponseEntity.badRequest().body(Map.of("message", "Stock not available for this blood group"));
            }
        }
        return ResponseEntity.notFound().build();
    }
    
    @PostMapping("/{id}/reject")
    public ResponseEntity<?> rejectRequest(@PathVariable Long id, HttpSession session) {
        User user = (User) session.getAttribute("user");
        if (user == null || !"ADMIN".equals(user.getRole())) {
            return ResponseEntity.status(403).body(Map.of("message", "Only admins can reject requests"));
        }

        Optional<BloodRequest> optionalReq = requestRepository.findById(id);
        if (optionalReq.isPresent()) {
            BloodRequest request = optionalReq.get();
            request.setStatus("REJECTED");
            requestRepository.save(request);
            return ResponseEntity.ok(Map.of("message", "Request rejected"));
        }
        return ResponseEntity.notFound().build();
    }
}
