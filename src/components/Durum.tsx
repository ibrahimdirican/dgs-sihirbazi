export function Yukleniyor() {
  return <p className="durum">Yükleniyor…</p>;
}

export function Hata({ mesaj }: { mesaj: string }) {
  return (
    <div className="durum hata-kutu">
      <strong>Bir sorun oluştu:</strong> {mesaj}
    </div>
  );
}

export function BosSonuc({ mesaj }: { mesaj: string }) {
  return <p className="durum bos-sonuc">{mesaj}</p>;
}
