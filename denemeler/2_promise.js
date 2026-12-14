function bekle(saniye) {
    return new Promise((resolve) => {
        setTimeout(() => {
            resolve(`${saniye} saniye geçti, ben hazırım!`);
        }, saniye * 1000);
    });
};

async function main() {

    console.log("Başladım");
    
    const sonuc = await bekle(2);
    console.log("Sonuç: ", sonuc);

    console.log("Bitirdim");
}


main();