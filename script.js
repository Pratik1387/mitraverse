/* =========================================
   PREMIUM INTERACTIONS
   REPLACE EXISTING JS
========================================= */

const soonCards = document.querySelectorAll('.soon');
const modal = document.getElementById('comingSoonModal');

soonCards.forEach(card=>{

    card.addEventListener('click',()=>{

        modal.classList.add('show');

    });

});

function closeModal(){

    modal.classList.remove('show');
}

window.addEventListener('click',(e)=>{

    if(e.target===modal){

        closeModal();
    }
});

/* ESC CLOSE */

document.addEventListener('keydown',(e)=>{

    if(e.key==="Escape"){

        closeModal();
    }
});

/* SCROLL REVEAL */

const reveals = document.querySelectorAll('.card,.cta');

window.addEventListener('scroll',revealOnScroll);

function revealOnScroll(){

    const trigger = window.innerHeight - 80;

    reveals.forEach(item=>{

        const top = item.getBoundingClientRect().top;

        if(top < trigger){

            item.classList.add('active');
            item.classList.add('reveal');
        }

    });

}

revealOnScroll();

/* PARALLAX EFFECT */

window.addEventListener('mousemove',(e)=>{

    const x = e.clientX / window.innerWidth;
    const y = e.clientY / window.innerHeight;

    document.querySelectorAll('.card').forEach(card=>{

        const moveX = (x - 0.5) * 6;
        const moveY = (y - 0.5) * 6;

        card.style.transform =
        `translate(${moveX}px, ${moveY}px)`;

    });

});