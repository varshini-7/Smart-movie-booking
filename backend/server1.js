const express = require("express");
const cors = require("cors");
const mysql = require("mysql2");

const app = express();
const db = mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "700@root",
    database: "smart_movie_booking"
});
db.connect(function(error) {

    if (error) {
        console.log("Database connection failed:", error.message);
        return;
    }

    console.log("MySQL database connected successfully!");

});

app.use(cors());
app.use(express.json());

app.get("/", function(req, res) {
    res.send("Smart Movie Booking Backend is running!");
});
app.get("/test-users", function(req, res) {
    res.send("Users API is working!");
});
app.post("/users", function(req, res) {

    const name = req.body.name;
    const phone = req.body.phone;

    console.log("User received:", name, phone);

    const sql = "INSERT INTO users (name, phone) VALUES (?, ?)";

    db.query(sql, [name, phone], function(error, result) {

        if (error) {
            console.log(error);
            res.status(500).send("Error saving user.");
            return;
        }

        res.send("User saved successfully!");

    });

});
app.get("/movies", function(req, res) {

    const sql = "SELECT * FROM movies";

    db.query(sql, function(error, results) {

        if (error) {
            console.log(error);
            res.status(500).send("Error getting movies.");
            return;
        }

        res.json(results);

    });

});
app.post("/movies", function(req, res) {

    const movieName = req.body.movie_name;
    const genre = req.body.genre;
    const language = req.body.language;
    const audience = req.body.audience;
    const rating = req.body.rating;

    const sql =
        "INSERT INTO movies (movie_name, genre, language, audience, rating) VALUES (?, ?, ?, ?, ?)";

    db.query(
        sql,
        [movieName, genre, language, audience, rating],
        function(error, result) {

            if (error) {
                console.log(error);
                res.status(500).send("Error saving movie.");
                return;
            }

            res.json({
                message: "Movie added successfully!",
                movie_id: result.insertId
            });

        }
    );

});
app.delete("/movies/:id", function(req, res) {

    const movieId = req.params.id;

    db.beginTransaction(function(error) {

        if (error) {
            console.log(error);
            res.status(500).send("Error starting transaction.");
            return;
        }

        // 1. Delete payments connected to bookings of this movie
        const deletePayments =
            "DELETE FROM payments WHERE booking_id IN " +
            "(SELECT booking_id FROM bookings WHERE show_id IN " +
            "(SELECT show_id FROM shows WHERE movie_id = ?))";

        db.query(deletePayments, [movieId], function(error) {

            if (error) {
                return db.rollback(function() {
                    console.log(error);
                    res.status(500).send("Error deleting payments.");
                });
            }

            // 2. Delete bookings
            const deleteBookings =
                "DELETE FROM bookings WHERE show_id IN " +
                "(SELECT show_id FROM shows WHERE movie_id = ?)";

            db.query(deleteBookings, [movieId], function(error) {

                if (error) {
                    return db.rollback(function() {
                        console.log(error);
                        res.status(500).send("Error deleting bookings.");
                    });
                }

                // 3. Delete seats
                const deleteSeats =
                    "DELETE FROM seats WHERE show_id IN " +
                    "(SELECT show_id FROM shows WHERE movie_id = ?)";

                db.query(deleteSeats, [movieId], function(error) {

                    if (error) {
                        return db.rollback(function() {
                            console.log(error);
                            res.status(500).send("Error deleting seats.");
                        });
                    }

                    // 4. Delete shows
                    const deleteShows =
                        "DELETE FROM shows WHERE movie_id = ?";

                    db.query(deleteShows, [movieId], function(error) {

                        if (error) {
                            return db.rollback(function() {
                                console.log(error);
                                res.status(500).send("Error deleting shows.");
                            });
                        }

                        // 5. Finally delete movie
                        const deleteMovie =
                            "DELETE FROM movies WHERE movie_id = ?";

                        db.query(deleteMovie, [movieId], function(error) {

                            if (error) {
                                return db.rollback(function() {
                                    console.log(error);
                                    res.status(500).send("Error deleting movie.");
                                });
                            }

                            db.commit(function(error) {

                                if (error) {
                                    return db.rollback(function() {
                                        console.log(error);
                                        res.status(500).send("Error completing deletion.");
                                    });
                                }

                                res.send("Movie and related data deleted successfully!");

                            });

                        });

                    });

                });

            });

        });

    });

});
app.get("/movies/:id", function(req, res) {

    const movieId = req.params.id;

    const sql = "SELECT * FROM movies WHERE movie_id = ?";

    db.query(sql, [movieId], function(error, results) {

        if (error) {
            console.log(error);
            res.status(500).send("Error getting movie.");
            return;
        }

        if (results.length === 0) {
            res.status(404).send("Movie not found.");
            return;
        }

        res.json(results[0]);

    });

});
app.post("/shows", function(req, res) {

    const movieId = req.body.movie_id;
    const showTime = req.body.show_time;

    const sql = "INSERT INTO shows (movie_id, show_time) VALUES (?, ?)";

    db.query(sql, [movieId, showTime], function(error, result) {

        if (error) {
            console.log(error);
            res.status(500).send("Error saving show.");
            return;
        }

                res.json({
            message: "Show added successfully!",
            show_id: result.insertId
        });

    });

});
 
app.post("/seats", function(req, res) {

    const showId = req.body.show_id;
    const seatNumber = req.body.seat_number;
    const status = req.body.status;

    const sql =
        "SELECT * FROM seats WHERE show_id = ? AND seat_number = ?";

    db.query(sql, [showId, seatNumber], function(error, results) {

        if (error) {
            console.log(error);
            res.status(500).send("Error checking seat.");
            return;
        }

        if (results.length > 0) {

            const updateSql =
                "UPDATE seats SET status = ? WHERE show_id = ? AND seat_number = ?";

            db.query(
                updateSql,
                [status, showId, seatNumber],
                function(error) {

                    if (error) {
                        console.log(error);
                        res.status(500).send("Error updating seat.");
                        return;
                    }

                    res.send("Seat updated successfully!");
                }
            );

        } else {

            const insertSql =
                "INSERT INTO seats (show_id, seat_number, status) VALUES (?, ?, ?)";

            db.query(
                insertSql,
                [showId, seatNumber, status],
                function(error) {

                    if (error) {
                        console.log(error);
                        res.status(500).send("Error saving seat.");
                        return;
                    }

                    res.send("Seat saved successfully!");
                }
            );

        }

    });

});
app.delete("/shows/:id", function(req, res) {

    const showId = req.params.id;

    const sql = "DELETE FROM shows WHERE show_id = ?";

    db.query(sql, [showId], function(error, result) {

        if (error) {
            console.log(error);
            res.status(500).send("Error deleting show.");
            return;
        }

        res.send("Show deleted successfully!");

    });

});
app.get("/shows", function(req, res) {

    const movieId = req.query.movie_id;

    let sql =
        "SELECT shows.show_id, shows.movie_id, movies.movie_name, shows.show_time " +
        "FROM shows JOIN movies ON shows.movie_id = movies.movie_id";

    let values = [];

    if (movieId) {
        sql += " WHERE shows.movie_id = ?";
        values.push(movieId);
    }

    db.query(sql, values, function(error, results) {

        if (error) {
            console.log(error);
            res.status(500).send("Error getting shows.");
            return;
        }

        res.json(results);

    });

});   
app.get("/seats", function(req, res) {

    const sql = "SELECT * FROM seats";

    db.query(sql, function(error, results) {

        if (error) {
            console.log(error);
            res.status(500).send("Error getting seats.");
            return;
        }

        res.json(results);

    });

});
app.get("/seats/:showId", function(req, res) {

    const showId = req.params.showId;

    const sql = "SELECT * FROM seats WHERE show_id = ?";

    db.query(sql, [showId], function(error, results) {

        if (error) {
            console.log(error);
            res.status(500).send("Error getting seats.");
            return;
        }

        res.json(results);

    });

});
app.post("/bookings", function(req, res) {

    const userId = req.body.user_id;
    const showId = req.body.show_id;
    const seatNumbers = req.body.seat_numbers;
    const foodItems = req.body.food_items;
    const paymentMethod = req.body.payment_method;

    const sql =
        "INSERT INTO bookings (user_id, show_id, seat_numbers, food_items, payment_method) VALUES (?, ?, ?, ?, ?)";

    db.query(
        sql,
        [userId, showId, seatNumbers, foodItems, paymentMethod],
        function(error, result) {

            if (error) {
                console.log(error);
                res.status(500).send("Error saving booking.");
                return;
            }

            const bookingId = result.insertId;

            const seatList = seatNumbers.split(", ");

            let completed = 0;

            seatList.forEach(function(seatNumber) {

                const seatSql =
                    "INSERT INTO seats (show_id, seat_number, status) VALUES (?, ?, 'Booked') " +
                    "ON DUPLICATE KEY UPDATE status = 'Booked'";

                db.query(
                    seatSql,
                    [showId, seatNumber],
                    function(error) {

                        if (error) {
                            console.log(error);
                            return;
                        }

                        completed++;

                        if (completed === seatList.length) {

                            res.json({
                                message: "Booking saved successfully!",
                                booking_id: bookingId
                            });

                        }

                    }
                );

            });

        }
    );

});
app.get("/users/by-phone/:phone", function(req, res) {

    const phone = req.params.phone;

    const sql = "SELECT user_id, name, phone FROM users WHERE phone = ?";

    db.query(sql, [phone], function(error, results) {

        if (error) {
            console.log(error);
            res.status(500).send("Error getting user.");
            return;
        }

        if (results.length === 0) {
            res.status(404).send("User not found.");
            return;
        }

        res.json(results[0]);

    });

});
app.post("/payments", function(req, res) {
    console.log("Payment request received:", req.body);

    const bookingId = req.body.booking_id;
    const paymentMethod = req.body.payment_method;

    const sql =
        "INSERT INTO payments (booking_id, payment_method, payment_status) VALUES (?, ?, ?)";

    db.query(
        sql,
        [bookingId, paymentMethod, "Success"],
        function(error, result) {

            if (error) {
                console.log(error);
                res.status(500).send("Error saving payment.");
                return;
            }

            res.json({
                message: "Payment saved successfully!",
                payment_id: result.insertId
            });

        }
    );

});
app.get("/bookings/user/:userId", function(req, res) {

    const userId = req.params.userId;

    const sql =
        "SELECT bookings.booking_id, bookings.show_id, " +
        "movies.movie_name, shows.show_time, " +
        "bookings.seat_numbers, bookings.food_items, " +
        "bookings.payment_method " +
        "FROM bookings " +
        "JOIN shows ON bookings.show_id = shows.show_id " +
        "JOIN movies ON shows.movie_id = movies.movie_id " +
        "WHERE bookings.user_id = ?";

    db.query(sql, [userId], function(error, results) {

        if (error) {
            console.log(error);
            res.status(500).send("Error getting bookings.");
            return;
        }

        res.json(results);

    });

});
app.get("/food", function(req, res) {

    const sql = "SELECT * FROM food";

    db.query(sql, function(error, results) {

        if (error) {
            console.log(error);
            res.status(500).send("Error getting food.");
            return;
        }

        res.json(results);

    });

});
app.post("/food", function(req, res) {

    const foodName = req.body.food_name;
    const price = req.body.price;

    const sql =
        "INSERT INTO food (food_name, price) VALUES (?, ?)";

    db.query(sql, [foodName, price], function(error, result) {

        if (error) {
            console.log(error);
            res.status(500).send("Error saving food.");
            return;
        }

        res.json({
            message: "Food added successfully!",
            food_id: result.insertId
        });

    });

});
app.delete("/food/:id", function(req, res) {

    const foodId = req.params.id;

    const sql = "DELETE FROM food WHERE food_id = ?";

    db.query(sql, [foodId], function(error, result) {

        if (error) {
            console.log(error);
            res.status(500).send("Error deleting food.");
            return;
        }

        res.send("Food deleted successfully!");

    });

});
const PORT = 3000;

app.listen(PORT, function() {
    console.log("Backend server running on http://localhost:" + PORT);
});