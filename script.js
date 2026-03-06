document.addEventListener('DOMContentLoaded', () => {
    // Generate QR Code
    const generateQR = () => {
        const qrContainer = document.getElementById('qrcode');
        const currentUrl = window.location.href;

        // Clear previous QR if any
        qrContainer.innerHTML = '';

        new QRCode(qrContainer, {
            text: currentUrl,
            width: 180,
            height: 180,
            colorDark: "#000000",
            colorLight: "#ffffff",
            correctLevel: QRCode.CorrectLevel.H
        });
    };

    generateQR();

    // Add click interactions for better UX
    const links = document.querySelectorAll('.link-card');
    const successMsg = document.getElementById('success-message');

    links.forEach(link => {
        link.addEventListener('click', () => {
            // Add followed class to show and jump the checkmark
            link.classList.add('followed');

            // Briefly highlight the success message
            successMsg.style.transform = 'scale(1.1)';
            successMsg.style.transition = 'transform 0.3s ease';

            setTimeout(() => {
                successMsg.style.transform = 'scale(1)';
            }, 300);
        });
    });

    // Handle logo load error (fallback if logo.png is missing)
    const logoImg = document.querySelector('.logo');
    logoImg.addEventListener('error', () => {
        logoImg.src = 'https://via.placeholder.com/140?text=Fuzzy+Friends';
    });
});
