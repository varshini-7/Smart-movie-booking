if (window.location.pathname.endsWith("index.html")) {

    const savedName = localStorage.getItem("userName");
    const savedPhone = localStorage.getItem("userPhone");

    if (!savedName || !savedPhone) {
        window.location.href = "login.html";
    }
}
const movieSearch = document.getElementById("movieSearch");

const genreFilter = document.getElementById("genreFilter");
const languageFilter = document.getElementById("languageFilter");
const audienceFilter = document.getElementById("audienceFilter");



function filterMovies() {

    const movieCards = document.querySelectorAll(".movie-card");

    const selectedGenre = genreFilter.value.trim().toLowerCase();
    const selectedLanguage = languageFilter.value.trim().toLowerCase();
    const selectedAudience = audienceFilter.value.trim().toLowerCase();
    const searchText = movieSearch.value.trim().toLowerCase();

    movieCards.forEach(function(movie) {

        const movieGenre =
            (movie.dataset.genre || "").trim().toLowerCase();

        const movieLanguage =
            (movie.dataset.language || "").trim().toLowerCase();

        const movieAudience =
            (movie.dataset.audience || "").trim().toLowerCase();

        const movieName =
            movie.querySelector("h3").textContent.trim().toLowerCase();

        const genreMatch =
            selectedGenre === "all genres" ||
            selectedGenre === movieGenre;

        const languageMatch =
            selectedLanguage === "all languages" ||
            selectedLanguage === movieLanguage;

        const audienceMatch =
            selectedAudience === "all audiences" ||
            selectedAudience === movieAudience;

        const searchMatch =
            movieName.includes(searchText);

        if (genreMatch && languageMatch && audienceMatch && searchMatch) {
            movie.style.display = "";
        } else {
            movie.style.display = "none";
        }

    });
}

if (genreFilter && languageFilter && audienceFilter && movieSearch) {

    genreFilter.addEventListener("change", filterMovies);
    languageFilter.addEventListener("change", filterMovies);
    audienceFilter.addEventListener("change", filterMovies);
    movieSearch.addEventListener("input", filterMovies);

}
const loginButton = document.getElementById("loginUser");

if (loginButton) {

    loginButton.addEventListener("click", function() {

    const name = document.getElementById("userName").value;
    const phone = document.getElementById("userPhone").value;

    if (name === "" || phone === "") {
        document.getElementById("loginMessage").textContent =
            "Please enter your name and phone number.";
        return;
    }

    if (phone.length !== 10) {
        document.getElementById("loginMessage").textContent =
            "Please enter a valid 10-digit phone number.";
        return;
    }

    document.getElementById("loginMessage").textContent =
    "Welcome, " + name + "! 👋";

fetch("http://localhost:3000/users", {
    method: "POST",
    headers: {
        "Content-Type": "application/json"
    },
    body: JSON.stringify({
        name: name,
        phone: phone
    })
})
.then(function(response) {
    return response.text();
})
.then(function(message) {

    console.log(message);

    localStorage.setItem("userName", name);
    localStorage.setItem("userPhone", phone);

    window.location.href = "index.html";

})
.catch(function(error) {

    console.log("Error:", error);
    document.getElementById("loginMessage").textContent =
        "Unable to connect to server.";

});

});
}
fetch("http://localhost:3000/movies")
    .then(function(response) {
        return response.json();
    })
    .then(function(movies) {

        console.log("Movies from database:", movies);

        const movieList = document.getElementById("movieList");

        if (!movieList) {
            return;
        }

        movies.forEach(function(movie) {

            const card = document.createElement("div");

            card.className = "movie-card";

            card.dataset.genre = movie.genre;
            card.dataset.language = movie.language;
            card.dataset.audience = movie.audience;

           card.innerHTML =
    "<h3>🎥 " + movie.movie_name + "</h3>" +
    "<p>⭐ " + movie.rating + " / 5</p>" +
    "<p>" + movie.genre + " • " + movie.language + "</p>" +
    '<button onclick="window.location.href=\'movie-details.html?id=' + movie.movie_id + '\'">View Details</button>';
            movieList.appendChild(card);

        });

    })
    .catch(function(error) {
        console.log("Error loading movies:", error);
    });
