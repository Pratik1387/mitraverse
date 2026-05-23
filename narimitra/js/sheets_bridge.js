const SCRIPT_URL = "https://script.google.com/macros/s/AKfycbykuiMg8_VgInDl_pmzNkPoJAOxaob40v_oiOg8RjELgF6DtAQKddF9SzxX6CMqUK4/exec ";

function submitToSheet(formElement) {
    const formData = new FormData(formElement);
    const params = new URLSearchParams();

    // We manually pull every field to be 100% sure nothing is missed
    formData.forEach((value, key) => {
        if (!(value instanceof File)) {
            params.append(key, value);
        }
    });

    // We use a simple fetch but with 'no-cors'
    fetch(`${SCRIPT_URL}?${params.toString()}`, {
        method: 'GET',
        mode: 'no-cors'
    })
    .then(() => {
        alert("Success! Please check the sheet now.");
        window.location.href = "index.html";
    })
    .catch(err => {
        alert("Check your connection.");
    });
}