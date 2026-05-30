package com.bloodbank.controller;

import com.bloodbank.model.BloodStock;
import com.bloodbank.model.User;
import com.bloodbank.repository.BloodStockRepository;
import jakarta.servlet.http.HttpSession;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/stock")
public class StockController {

    @Autowired
    private BloodStockRepository stockRepository;

    @GetMapping
    public ResponseEntity<?> getAllStock() {
        return ResponseEntity.ok(stockRepository.findAll());
    }

    @PostMapping("/update")
    public ResponseEntity<?> updateStock(@RequestBody BloodStock stockUpdate, HttpSession session) {
        User user = (User) session.getAttribute("user");
        if (user == null || !"ADMIN".equals(user.getRole())) {
            return ResponseEntity.status(403).body(Map.of("message", "Only admins can update stock"));
        }

        Optional<BloodStock> optionalStock = stockRepository.findByBloodGroup(stockUpdate.getBloodGroup());
        BloodStock stock;
        if (optionalStock.isPresent()) {
            stock = optionalStock.get();
            stock.setUnits(stock.getUnits() + stockUpdate.getUnits());
        } else {
            stock = stockUpdate;
        }
        stockRepository.save(stock);
        return ResponseEntity.ok(Map.of("message", "Stock updated successfully"));
    }
}
