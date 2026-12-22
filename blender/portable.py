"""Keep machine-specific defaults out of generated Blender files and stills."""
import bpy


def prepare_scene():
    for scene in bpy.data.scenes:
        scene.render.use_stamp_filename = False
        scene.render.use_stamp_date = False
        scene.render.use_stamp_hostname = False
        scene.render.filepath = '//render.png'
    # The Shading workspace has a file browser, even in background mode.
    # Blender serializes the whole directory buffer, including bytes after
    # the terminator. Clear the previous path before setting a relative one.
    for screen in bpy.data.screens:
        for area in screen.areas:
            for space in area.spaces:
                if space.type == 'FILE_BROWSER' and space.params:
                    space.params.directory = b'/' * 767
                    space.params.directory = b'//'
