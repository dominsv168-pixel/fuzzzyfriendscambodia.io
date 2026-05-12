import qrcode
from PIL import Image
import os

def generate_qr_with_logo(url, logo_path, output_path):
    # Create QR code object
    qr = qrcode.QRCode(
        version=1,
        error_correction=qrcode.constants.ERROR_CORRECT_H,
        box_size=10,
        border=4,
    )
    
    # Add data
    qr.add_data(url)
    qr.make(fit=True)

    # Create an image from the QR Code instance
    qr_img = qr.make_image(fill_color="#2d3436", back_color="white").convert('RGB')

    # Open the logo
    if os.path.exists(logo_path):
        logo = Image.open(logo_path)
        
        # Calculate the size of the logo
        # It should not exceed 25% of the QR code size
        qr_width, qr_height = qr_img.size
        logo_max_size = qr_width // 4
        
        # Resize logo
        logo.thumbnail((logo_max_size, logo_max_size), Image.Resampling.LANCZOS)
        
        # Calculate position to center the logo
        logo_width, logo_height = logo.size
        pos = ((qr_width - logo_width) // 2, (qr_height - logo_height) // 2)
        
        # Create a white background for the logo to make it stand out
        # (Optional: adds a small border around the logo)
        border_size = 4
        logo_bg = Image.new('RGB', (logo_width + border_size, logo_height + border_size), 'white')
        qr_img.paste(logo_bg, ((qr_width - logo_bg.width) // 2, (qr_height - logo_bg.height) // 2))
        
        # Paste the logo on the QR code
        qr_img.paste(logo, pos, mask=logo if logo.mode == 'RGBA' else None)
    else:
        print(f"Logo not found at {logo_path}")

    # Save the QR code
    qr_img.save(output_path)
    print(f"QR code saved to {output_path}")

if __name__ == "__main__":
    url = "https://dominsv168-pixel.github.io/fuzzzyfriendscambodia.io/"
    logo_path = "logo.png"
    output_path = "qr_with_logo.png"
    
    generate_qr_with_logo(url, logo_path, output_path)
