import re
import os
from pypdf import PdfReader

def extract_text_from_file(file_path):
    """Extract raw text from PDF or text file."""
    ext = os.path.splitext(file_path)[1].lower()
    text = ""
    if ext == '.pdf':
        try:
            reader = PdfReader(file_path)
            for page in reader.pages:
                page_text = page.extract_text()
                if page_text:
                    text += page_text + "\n"
        except Exception as e:
            text = f"PDF extraction error: {str(e)}"
    else:
        # Image or text fallback
        text = "File uploaded (image/binary format). Ready for manual verification or OCR."
    return text

def parse_inbody_text(text):
    """
    Parse standard InBody report fields using regex.
    Returns extracted dictionary and list of missing fields.
    """
    extracted = {}
    
    # 1. Height
    h_match = re.search(r'(?:Height|HT|Stature)[:\s]+([\d.]+)\s*(?:cm)?', text, re.IGNORECASE)
    if h_match:
        try:
            extracted['height'] = float(h_match.group(1))
        except ValueError:
            pass

    # 2. Weight
    w_match = re.search(r'(?:Weight|WT)[:\s]+([\d.]+)\s*(?:kg)?', text, re.IGNORECASE)
    if w_match:
        try:
            extracted['weight'] = float(w_match.group(1))
        except ValueError:
            pass

    # 3. Skeletal Muscle Mass (SMM)
    smm_match = re.search(r'(?:Skeletal\s*Muscle\s*Mass|SMM)[:\s]+([\d.]+)\s*(?:kg)?', text, re.IGNORECASE)
    if smm_match:
        try:
            extracted['skeletal_muscle_mass'] = float(smm_match.group(1))
        except ValueError:
            pass

    # 4. Body Fat Mass (BFM)
    bfm_match = re.search(r'(?:Body\s*Fat\s*Mass|BFM)[:\s]+([\d.]+)\s*(?:kg)?', text, re.IGNORECASE)
    if bfm_match:
        try:
            extracted['body_fat_mass'] = float(bfm_match.group(1))
        except ValueError:
            pass

    # 5. Percent Body Fat (PBF)
    pbf_match = re.search(r'(?:Percent\s*Body\s*Fat|PBF|Body\s*Fat\s*Percentage)[:\s]+([\d.]+)\s*%', text, re.IGNORECASE)
    if not pbf_match:
        pbf_match = re.search(r'(?:PBF)[:\s]+([\d.]+)', text, re.IGNORECASE)
    if pbf_match:
        try:
            extracted['percent_body_fat'] = float(pbf_match.group(1))
        except ValueError:
            pass

    # 6. BMI
    bmi_match = re.search(r'(?:BMI|Body\s*Mass\s*Index)[:\s]+([\d.]+)', text, re.IGNORECASE)
    if bmi_match:
        try:
            extracted['bmi'] = float(bmi_match.group(1))
        except ValueError:
            pass

    # 7. Basal Metabolic Rate (BMR)
    bmr_match = re.search(r'(?:Basal\s*Metabolic\s*Rate|BMR)[:\s]+([\d]+)\s*(?:kcal)?', text, re.IGNORECASE)
    if bmr_match:
        try:
            extracted['basal_metabolic_rate'] = int(bmr_match.group(1))
        except ValueError:
            pass

    # 8. Visceral Fat Level
    vfl_match = re.search(r'(?:Visceral\s*Fat\s*Level|VFL)[:\s]+([\d]+)', text, re.IGNORECASE)
    if vfl_match:
        try:
            extracted['visceral_fat_level'] = int(vfl_match.group(1))
        except ValueError:
            pass

    # 9. Total Body Water (TBW)
    tbw_match = re.search(r'(?:Total\s*Body\s*Water|TBW)[:\s]+([\d.]+)\s*(?:L)?', text, re.IGNORECASE)
    if tbw_match:
        try:
            extracted['total_body_water'] = float(tbw_match.group(1))
        except ValueError:
            pass

    # 10. InBody Score
    score_match = re.search(r'(?:InBody\s*Score)[:\s]+([\d]+)', text, re.IGNORECASE)
    if score_match:
        try:
            extracted['inbody_score'] = int(score_match.group(1))
        except ValueError:
            pass

    # Segmental lean analysis attempt
    segmental = {}
    ra_match = re.search(r'(?:Right\s*Arm|RA)[:\s]+([\d.]+)\s*kg', text, re.IGNORECASE)
    if ra_match:
        segmental['right_arm'] = float(ra_match.group(1))
    la_match = re.search(r'(?:Left\s*Arm|LA)[:\s]+([\d.]+)\s*kg', text, re.IGNORECASE)
    if la_match:
        segmental['left_arm'] = float(la_match.group(1))
    tr_match = re.search(r'(?:Trunk|TR)[:\s]+([\d.]+)\s*kg', text, re.IGNORECASE)
    if tr_match:
        segmental['trunk'] = float(tr_match.group(1))
    rl_match = re.search(r'(?:Right\s*Leg|RL)[:\s]+([\d.]+)\s*kg', text, re.IGNORECASE)
    if rl_match:
        segmental['right_leg'] = float(rl_match.group(1))
    ll_match = re.search(r'(?:Left\s*Leg|LL)[:\s]+([\d.]+)\s*kg', text, re.IGNORECASE)
    if ll_match:
        segmental['left_leg'] = float(ll_match.group(1))
    if segmental:
        extracted['segmental_lean'] = segmental

    required_fields = ['weight', 'height', 'skeletal_muscle_mass', 'body_fat_mass', 'percent_body_fat']
    missing_fields = [f for f in required_fields if f not in extracted]

    # Auto-calculate BMI if height and weight exist but BMI is missing
    if 'bmi' not in extracted and 'weight' in extracted and 'height' in extracted and extracted['height'] > 0:
        h_m = extracted['height'] / 100.0
        extracted['bmi'] = round(extracted['weight'] / (h_m * h_m), 1)

    return extracted, missing_fields
