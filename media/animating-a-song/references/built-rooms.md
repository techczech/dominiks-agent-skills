# Built rooms

Use this when the camera should move through a place. It takes longer than flat drawings, so begin with one shot. This is an outline of the method. The code for it is not included here.

## Drawn people in three-dimensional rooms

A drawn character can keep its look inside a modelled room. This worked better for our films than modelling the characters as solid puppets.

1. Build the rooms and objects in Blender from a Python script. One function for each shot.
2. Move an invisible puppet for each character, so that feet, hands and contact are worked out in the room.
3. For every picture, write down where the camera sees each joint.
4. Change your drawing code to take the joints as given instead of working them out, and draw the character on a transparent background. Draw the hands separately.
5. Stand each drawing on a card that faces the camera, at the puppet's place, and light it with the room. Put the hands in front of what they hold.

Watch for:

- Drawn heads are often wider than the puppet's. Move a free hand out so that it does not cover the face.
- A card facing the camera cannot lie flat on a bed. Stand it in front of the bed and hide the edge.
- From behind, use a back view of the drawing.
- Bright lights wash out flat colour. Limit the light on the cards and look at the faces.

## The camera

Give each move a reason: it follows somebody, reveals something, or comes closer to a face. Keep the camera still during an important reaction. Keep a piece of the room in the foreground when you turn round, so that people know where they are.

## Working speed

- Draft at a small size with few samples, and only the shots you are changing.
- Give each full render an empty folder. Old pictures left in a folder end up in the film.
- Note how long a picture takes and multiply before starting the full film. At 25 pictures a second, three minutes is 4,500 pictures.
- Shots do not depend on one another, so render several at once if the machine has room.
- Give anything random a fixed seed for each shot, and finish any physics simulation before drawing. Then a single picture can be made again.

Join the numbered pictures and the recording at the end:

```sh
ffmpeg -framerate 25 -start_number 1 -i frames/%05d.png -i song.mp3 -map 0:v -map 1:a -c:v libx264 -crf 19 \
  -vf "scale=out_range=tv:out_color_matrix=bt709,format=yuv420p" -color_range tv -colorspace bt709 \
  -c:a aac -b:a 256k -movflags +faststart film.mp4
```
